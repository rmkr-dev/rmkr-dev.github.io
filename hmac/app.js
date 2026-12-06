(function () {
  "use strict";

  var lib = window.RMKR_HMAC;
  if (!lib) return;

  var SAMPLES = {
    github: {
      secret: "sample-github-webhook-secret",
      timestamp: "",
      payload: '{"action":"opened","number":42,"repository":{"full_name":"rmkr-dev/demo"}}',
      received: ""
    },
    stripe: {
      secret: "whsec_sample_stripe_test_secret",
      timestamp: "1700000000",
      payload: '{"id":"evt_test_123","type":"invoice.paid"}',
      received: ""
    },
    slack: {
      secret: "sample_slack_signing_secret_demo",
      timestamp: "1531420618",
      payload: "token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&command=%2Fweather&text=94070",
      received: ""
    },
    generic: {
      secret: "sample-shared-api-secret",
      timestamp: "",
      payload: "GET\n/v1/orders\n2026-12-06T10:00:00Z",
      received: ""
    }
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cardHtml(title, value, extraClass) {
    var cls = "tool-card" + (extraClass ? " " + extraClass : "");
    return (
      '<div class="' + cls + '">' +
        "<h3>" + escapeHtml(title) + "</h3>" +
        "<p>" + escapeHtml(value) + "</p>" +
      "</div>"
    );
  }

  function ready() {
    var presetEl = document.getElementById("preset");
    var algoEl = document.getElementById("algo");
    var formatEl = document.getElementById("format");
    var prefixEl = document.getElementById("prefix");
    var secretEl = document.getElementById("secret");
    var toggleSecretEl = document.getElementById("toggleSecret");
    var timestampWrapEl = document.getElementById("timestampWrap");
    var timestampEl = document.getElementById("timestamp");
    var useNowEl = document.getElementById("useNow");
    var receivedEl = document.getElementById("received");
    var payloadEl = document.getElementById("payload");
    var payloadMetaEl = document.getElementById("payloadMeta");
    var toLfEl = document.getElementById("toLf");
    var trimTailEl = document.getElementById("trimTail");
    var statusEl = document.getElementById("status");
    var diagBoxEl = document.getElementById("diagBox");
    var diagListEl = document.getElementById("diagList");
    var cardsEl = document.getElementById("cards");
    var outputEl = document.getElementById("output");

    var lastResult = null;
    var computeSeq = 0;

    function setStatus(msg, kind) {
      if (window.RMKR && RMKR.setStatus) RMKR.setStatus(statusEl, msg, kind);
      else {
        statusEl.textContent = msg || "";
        statusEl.className = "status" + (kind ? " " + kind : "");
      }
    }

    function updatePayloadMeta() {
      var info = lib.inspectPayloadBytes(payloadEl.value);
      payloadMetaEl.textContent =
        info.byteLength +
        " bytes · Line endings: " +
        info.lineEndings +
        (info.hasTrailingNewline ? " · trailing newline" : "");
    }

    function syncPresetControls() {
      var presetId = presetEl.value;
      var preset = lib.PRESETS[presetId];
      var isGeneric = presetId === "generic";
      algoEl.disabled = !isGeneric;
      formatEl.disabled = !isGeneric;
      prefixEl.disabled = !isGeneric;
      if (!isGeneric && preset) {
        algoEl.value = preset.algo;
        formatEl.value = preset.format;
        prefixEl.value = preset.prefix;
      }
      timestampWrapEl.hidden = !(preset && preset.usesTimestamp);
      if (preset && preset.usesTimestamp && !timestampEl.value.trim()) {
        timestampEl.value = String(Math.floor(Date.now() / 1000));
      }
    }

    function renderResult(res) {
      lastResult = res;
      var cards = [];

      if (res.verification.provided) {
        cards.push(
          cardHtml(
            "Verification",
            res.verification.matched ? "MATCHED (constant-time)" : "MISMATCH",
            res.verification.matched ? "hmac-verify-ok" : "hmac-verify-err"
          )
        );
      } else {
        cards.push(cardHtml("Mode", "Signature generated (paste received signature to verify)"));
      }

      cards.push(cardHtml(res.headerName, res.headerValue));
      cards.push(cardHtml("Raw Digest (" + res.algo + " / " + res.format + ")", res.digest));
      cards.push(
        cardHtml(
          "Payload & Canonical Size",
          res.payloadInfo.byteLength +
            " body bytes / " +
            res.canonicalBytes +
            " signed bytes (" +
            res.payloadInfo.lineEndings +
            ")"
        )
      );

      if (res.timestampCheck) {
        cards.push(
          cardHtml(
            "Replay Window (±" + res.timestampCheck.toleranceSeconds + "s)",
            res.timestampCheck.message,
            res.timestampCheck.withinTolerance ? "hmac-verify-ok" : "hmac-verify-err"
          )
        );
      }

      cardsEl.innerHTML = cards.join("");

      var diags = res.verification.diagnostics || [];
      if (diags.length) {
        diagListEl.innerHTML = diags.map(function (d) {
          return "<li>" + escapeHtml(d) + "</li>";
        }).join("");
        diagBoxEl.hidden = false;
      } else {
        diagBoxEl.hidden = true;
        diagListEl.innerHTML = "";
      }

      var lines = [
        "Preset: " + lib.PRESETS[res.preset].label,
        "HTTP Header: " + res.fullHeaderLine,
        "Algorithm: HMAC-" + res.algo,
        "Output Encoding: " + res.format,
        "Canonical Input (" + res.canonicalBytes + " UTF-8 bytes):",
        "---",
        res.canonicalInput
      ];
      outputEl.textContent = lines.join("\n");

      if (res.verification.provided) {
        if (res.verification.matched && res.timestampCheck && !res.timestampCheck.withinTolerance) {
          setStatus("Signature matched cryptographically, but timestamp is outside replay window.", "err");
        } else if (res.verification.matched) {
          setStatus("Signature verified locally (constant-time match).", "ok");
        } else {
          setStatus("Signature mismatch — inspect diagnostics below.", "err");
        }
      } else {
        setStatus("Computed HMAC-" + res.algo + " locally.", "ok");
      }
    }

    function run() {
      updatePayloadMeta();
      var seq = ++computeSeq;
      if (!secretEl.value) {
        lastResult = null;
        cardsEl.innerHTML = "";
        diagBoxEl.hidden = true;
        outputEl.textContent = "Enter a signing secret to compute or verify an HMAC signature.";
        setStatus("Enter a signing secret.", "err");
        return Promise.resolve();
      }
      return lib
        .evaluateWebhookSignature({
          preset: presetEl.value,
          secret: secretEl.value,
          payload: payloadEl.value,
          algo: algoEl.value,
          format: formatEl.value,
          prefix: prefixEl.value,
          timestamp: timestampEl.value,
          received: receivedEl.value
        })
        .then(function (res) {
          if (seq !== computeSeq) return;
          renderResult(res);
        })
        .catch(function (err) {
          if (seq !== computeSeq) return;
          lastResult = null;
          cardsEl.innerHTML = "";
          diagBoxEl.hidden = true;
          outputEl.textContent = "";
          setStatus(err && err.message ? err.message : String(err), "err");
        });
    }

    function loadSampleForPreset(presetId) {
      var sample = SAMPLES[presetId] || SAMPLES.generic;
      secretEl.value = sample.secret;
      payloadEl.value = sample.payload;
      timestampEl.value = sample.timestamp || "";
      if (presetId === "generic") {
        algoEl.value = "SHA-256";
        formatEl.value = "hex";
        prefixEl.value = "";
      }
      syncPresetControls();
      lib
        .evaluateWebhookSignature({
          preset: presetId,
          secret: secretEl.value,
          payload: payloadEl.value,
          algo: algoEl.value,
          format: formatEl.value,
          prefix: prefixEl.value,
          timestamp: timestampEl.value
        })
        .then(function (res) {
          receivedEl.value = res.headerValue;
          return run();
        });
    }

    toggleSecretEl.addEventListener("click", function () {
      var showing = secretEl.type === "text";
      secretEl.type = showing ? "password" : "text";
      toggleSecretEl.textContent = showing ? "Show" : "Hide";
      toggleSecretEl.setAttribute("aria-pressed", String(!showing));
    });

    useNowEl.addEventListener("click", function () {
      timestampEl.value = String(Math.floor(Date.now() / 1000));
      run();
    });

    toLfEl.addEventListener("click", function () {
      payloadEl.value = lib.normalizeLineEndings(payloadEl.value, "lf");
      run();
    });

    trimTailEl.addEventListener("click", function () {
      payloadEl.value = lib.normalizeLineEndings(payloadEl.value, "trim-end");
      run();
    });

    presetEl.addEventListener("change", function () {
      syncPresetControls();
      run();
    });

    [algoEl, formatEl, prefixEl, secretEl, timestampEl, receivedEl, payloadEl].forEach(function (el) {
      el.addEventListener("input", run);
    });

    document.getElementById("run").addEventListener("click", run);

    document.getElementById("copyHeader").addEventListener("click", function () {
      if (!lastResult) return setStatus("Compute a signature first.", "err");
      RMKR.copy(lastResult.fullHeaderLine).then(function () {
        setStatus("Copied HTTP header line.", "ok");
      });
    });

    document.getElementById("copySig").addEventListener("click", function () {
      if (!lastResult) return setStatus("Compute a signature first.", "err");
      RMKR.copy(lastResult.digest).then(function () {
        setStatus("Copied digest.", "ok");
      });
    });

    document.getElementById("copyCurl").addEventListener("click", function () {
      if (!lastResult) return setStatus("Compute a signature first.", "err");
      var safeHeader = lastResult.fullHeaderLine.replace(/'/g, "'\\''");
      var safeBody = payloadEl.value.replace(/'/g, "'\\''");
      var lines = [
        "curl -X POST https://example.com/webhook \\",
        "  -H 'Content-Type: application/json' \\",
        "  -H '" + safeHeader + "' \\"
      ];
      if (lastResult.preset === "slack" && lastResult.timestamp !== null) {
        lines.push("  -H 'X-Slack-Request-Timestamp: " + lastResult.timestamp + "' \\");
      }
      lines.push("  --data-raw '" + safeBody + "'");
      RMKR.copy(lines.join("\n")).then(function () {
        setStatus("Copied cURL snippet.", "ok");
      });
    });

    document.getElementById("loadSample").addEventListener("click", function () {
      loadSampleForPreset(presetEl.value);
    });

    document.getElementById("clear").addEventListener("click", function () {
      secretEl.value = "";
      receivedEl.value = "";
      payloadEl.value = "";
      timestampEl.value = "";
      lastResult = null;
      cardsEl.innerHTML = "";
      diagBoxEl.hidden = true;
      outputEl.textContent = "Enter a signing secret and payload to compute the HMAC signature.";
      updatePayloadMeta();
      setStatus("", "");
      secretEl.focus();
    });

    loadSampleForPreset("github");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
  } else {
    ready();
  }
})();
