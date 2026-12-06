(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.RMKR_HMAC = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var SUPPORTED_ALGOS = ["SHA-256", "SHA-512", "SHA-1"];
  var SUPPORTED_FORMATS = ["hex", "hex-upper", "base64", "base64url"];
  var PRESETS = {
    generic: {
      id: "generic",
      label: "Generic HMAC",
      headerName: "X-Signature",
      algo: "SHA-256",
      format: "hex",
      prefix: "",
      usesTimestamp: false
    },
    github: {
      id: "github",
      label: "GitHub (X-Hub-Signature-256)",
      headerName: "X-Hub-Signature-256",
      algo: "SHA-256",
      format: "hex",
      prefix: "sha256=",
      usesTimestamp: false
    },
    stripe: {
      id: "stripe",
      label: "Stripe (Stripe-Signature)",
      headerName: "Stripe-Signature",
      algo: "SHA-256",
      format: "hex",
      prefix: "v1=",
      usesTimestamp: true
    },
    slack: {
      id: "slack",
      label: "Slack (X-Slack-Signature)",
      headerName: "X-Slack-Signature",
      algo: "SHA-256",
      format: "hex",
      prefix: "v0=",
      usesTimestamp: true
    }
  };

  function getCryptoSubtle() {
    if (
      typeof globalThis !== "undefined" &&
      globalThis.crypto &&
      globalThis.crypto.subtle
    ) {
      return globalThis.crypto.subtle;
    }
    throw new Error("Web Crypto API (crypto.subtle) is unavailable in this environment.");
  }

  function utf8Encode(str) {
    return new TextEncoder().encode(String(str == null ? "" : str));
  }

  function bytesToHex(bytes, upper) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var out = "";
    for (var i = 0; i < arr.length; i++) {
      var h = arr[i].toString(16);
      if (h.length < 2) h = "0" + h;
      out += h;
    }
    return upper ? out.toUpperCase() : out;
  }

  function bytesToBase64(bytes) {
    var arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var bin = "";
    for (var i = 0; i < arr.length; i++) {
      bin += String.fromCharCode(arr[i]);
    }
    if (typeof btoa === "function") {
      return btoa(bin);
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.from(arr).toString("base64");
    }
    throw new Error("Base64 encoding is unavailable in this environment.");
  }

  function formatDigest(bytes, format) {
    var fmt = format || "hex";
    if (fmt === "hex") return bytesToHex(bytes, false);
    if (fmt === "hex-upper") return bytesToHex(bytes, true);
    if (fmt === "base64") return bytesToBase64(bytes);
    if (fmt === "base64url") {
      return bytesToBase64(bytes)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/g, "");
    }
    throw new Error("Unsupported output format: " + fmt);
  }

  function constantTimeEqual(a, b) {
    var ba = utf8Encode(a);
    var bb = utf8Encode(b);
    var maxLen = Math.max(ba.length, bb.length);
    var diff = ba.length ^ bb.length;
    for (var i = 0; i < maxLen; i++) {
      var ca = i < ba.length ? ba[i] : 0;
      var cb = i < bb.length ? bb[i] : 0;
      diff |= ca ^ cb;
    }
    return diff === 0;
  }

  function inspectPayloadBytes(payload) {
    var text = String(payload == null ? "" : payload);
    var bytes = utf8Encode(text);
    var crlfMatches = text.match(/\r\n/g);
    var crlfCount = crlfMatches ? crlfMatches.length : 0;
    var stripped = text.replace(/\r\n/g, "");
    var lfMatches = stripped.match(/\n/g);
    var lfCount = lfMatches ? lfMatches.length : 0;
    var lineEndings = "None";
    if (crlfCount > 0 && lfCount > 0) lineEndings = "Mixed (CRLF + LF)";
    else if (crlfCount > 0) lineEndings = "CRLF (\\r\\n)";
    else if (lfCount > 0) lineEndings = "LF (\\n)";
    return {
      byteLength: bytes.length,
      charLength: text.length,
      crlfCount: crlfCount,
      lfCount: lfCount,
      lineEndings: lineEndings,
      hasTrailingNewline: /(?:\r\n|\n)$/.test(text)
    };
  }

  function normalizeLineEndings(payload, mode) {
    var text = String(payload == null ? "" : payload);
    if (mode === "lf") return text.replace(/\r\n/g, "\n");
    if (mode === "crlf") return text.replace(/\r?\n/g, "\r\n");
    if (mode === "trim-end") return text.replace(/(?:\r\n|\n)+$/g, "");
    throw new Error("Unknown normalization mode: " + mode);
  }

  function stripOptionalHeaderName(raw) {
    var s = String(raw == null ? "" : raw).trim();
    var m = s.match(/^[A-Za-z0-9-]{2,40}:\s*(.+)$/);
    return m ? m[1].trim() : s;
  }

  function parseReceivedSignature(rawInput, preset) {
    var cleaned = stripOptionalHeaderName(rawInput);
    if (!cleaned) {
      return { raw: "", provided: false, candidates: [], timestamp: null, algHint: null };
    }

    if (preset === "stripe") {
      var parts = cleaned.split(",");
      var ts = null;
      var v1s = [];
      var v0s = [];
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (!part) continue;
        var eq = part.indexOf("=");
        if (eq < 1) continue;
        var k = part.slice(0, eq).trim();
        var v = part.slice(eq + 1).trim();
        if (k === "t" && /^\d+$/.test(v)) ts = Number(v);
        else if (k === "v1" && v) v1s.push(v);
        else if (k === "v0" && v) v0s.push(v);
      }
      var candidates = v1s.length ? v1s : [cleaned];
      return {
        raw: cleaned,
        provided: true,
        timestamp: ts,
        v1: v1s,
        v0: v0s,
        candidates: candidates,
        algHint: null
      };
    }

    if (preset === "github") {
      var ghLower = cleaned.toLowerCase();
      if (ghLower.indexOf("sha256=") === 0) {
        return {
          raw: cleaned,
          provided: true,
          timestamp: null,
          candidates: [cleaned.slice(7).trim()],
          algHint: "SHA-256"
        };
      }
      if (ghLower.indexOf("sha1=") === 0) {
        return {
          raw: cleaned,
          provided: true,
          timestamp: null,
          candidates: [cleaned.slice(5).trim()],
          algHint: "SHA-1"
        };
      }
      return {
        raw: cleaned,
        provided: true,
        timestamp: null,
        candidates: [cleaned],
        algHint: null
      };
    }

    if (preset === "slack") {
      if (cleaned.toLowerCase().indexOf("v0=") === 0) {
        return {
          raw: cleaned,
          provided: true,
          timestamp: null,
          candidates: [cleaned.slice(3).trim()],
          algHint: "SHA-256"
        };
      }
      return {
        raw: cleaned,
        provided: true,
        timestamp: null,
        candidates: [cleaned],
        algHint: null
      };
    }

    return {
      raw: cleaned,
      provided: true,
      timestamp: null,
      candidates: [cleaned],
      algHint: null
    };
  }

  function parseTimestampValue(ts) {
    if (ts === null || ts === undefined || String(ts).trim() === "") {
      return null;
    }
    var s = String(ts).trim();
    if (!/^-?\d+$/.test(s)) {
      throw new Error("Timestamp must be an integer Unix epoch in seconds.");
    }
    var n = Number(s);
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new Error("Timestamp must be a non-negative Unix epoch in seconds.");
    }
    return n;
  }

  function buildCanonicalPayload(opts) {
    var presetId = (opts && opts.preset) || "generic";
    var preset = PRESETS[presetId];
    if (!preset) throw new Error("Unsupported preset: " + presetId);

    var payload = String(opts && opts.payload != null ? opts.payload : "");
    var parsedTs = parseTimestampValue(opts && opts.timestamp);

    if (presetId === "stripe") {
      if (parsedTs === null) {
        throw new Error("Stripe-Signature requires a Unix timestamp (t=).");
      }
      return {
        preset: presetId,
        headerName: preset.headerName,
        algo: "SHA-256",
        format: "hex",
        prefix: "v1=",
        timestamp: parsedTs,
        canonicalInput: String(parsedTs) + "." + payload
      };
    }

    if (presetId === "slack") {
      if (parsedTs === null) {
        throw new Error("Slack X-Slack-Signature requires a Unix timestamp.");
      }
      return {
        preset: presetId,
        headerName: preset.headerName,
        algo: "SHA-256",
        format: "hex",
        prefix: "v0=",
        timestamp: parsedTs,
        canonicalInput: "v0:" + String(parsedTs) + ":" + payload
      };
    }

    if (presetId === "github") {
      return {
        preset: presetId,
        headerName: preset.headerName,
        algo: "SHA-256",
        format: "hex",
        prefix: "sha256=",
        timestamp: null,
        canonicalInput: payload
      };
    }

    var algo = (opts && opts.algo) || "SHA-256";
    if (SUPPORTED_ALGOS.indexOf(algo) === -1) {
      throw new Error("Unsupported algorithm: " + algo);
    }
    var format = (opts && opts.format) || "hex";
    if (SUPPORTED_FORMATS.indexOf(format) === -1) {
      throw new Error("Unsupported output format: " + format);
    }
    var prefix = opts && opts.prefix != null ? String(opts.prefix) : "";
    return {
      preset: "generic",
      headerName: "X-Signature",
      algo: algo,
      format: format,
      prefix: prefix,
      timestamp: null,
      canonicalInput: payload
    };
  }

  function checkTimestampTolerance(timestampSec, nowSec, toleranceSec) {
    var tol = toleranceSec == null ? 300 : Number(toleranceSec);
    var now = nowSec == null ? Math.floor(Date.now() / 1000) : Number(nowSec);
    var delta = now - timestampSec;
    if (Math.abs(delta) <= tol) {
      return {
        ageSeconds: delta,
        toleranceSeconds: tol,
        withinTolerance: true,
        status: "fresh",
        message: "Timestamp is within ±" + tol + "s replay window (delta " + delta + "s)."
      };
    }
    return {
      ageSeconds: delta,
      toleranceSeconds: tol,
      withinTolerance: false,
      status: delta > 0 ? "expired" : "future",
      message:
        delta > 0
          ? "Timestamp is " + delta + "s old (exceeds " + tol + "s tolerance)."
          : "Timestamp is " + Math.abs(delta) + "s in the future (exceeds " + tol + "s tolerance)."
    };
  }

  function computeHmacBytes(opts) {
    var secret = opts && opts.secret != null ? String(opts.secret) : "";
    if (!secret) {
      return Promise.reject(new Error("Signing secret is required."));
    }
    var algo = (opts && opts.algo) || "SHA-256";
    if (SUPPORTED_ALGOS.indexOf(algo) === -1) {
      return Promise.reject(new Error("Unsupported algorithm: " + algo));
    }
    var message = opts && opts.message != null ? String(opts.message) : "";
    var subtle = getCryptoSubtle();
    return subtle
      .importKey(
        "raw",
        utf8Encode(secret),
        { name: "HMAC", hash: { name: algo } },
        false,
        ["sign"]
      )
      .then(function (key) {
        return subtle.sign("HMAC", key, utf8Encode(message));
      })
      .then(function (sig) {
        return new Uint8Array(sig);
      });
  }

  function formatHeaderOutput(spec, rawDigest) {
    if (spec.preset === "stripe") {
      return "t=" + spec.timestamp + ",v1=" + rawDigest;
    }
    return (spec.prefix || "") + rawDigest;
  }

  function stripKnownPrefix(candidate, prefix) {
    if (!prefix) return candidate;
    if (candidate.indexOf(prefix) === 0) {
      return candidate.slice(prefix.length);
    }
    return candidate;
  }

  function matchesAnyCandidate(expectedDigest, expectedHeader, candidates, prefix) {
    for (var i = 0; i < candidates.length; i++) {
      var cand = candidates[i];
      var stripped = stripKnownPrefix(cand, prefix);
      if (
        constantTimeEqual(expectedDigest, cand) ||
        constantTimeEqual(expectedDigest, stripped) ||
        constantTimeEqual(expectedHeader, cand)
      ) {
        return true;
      }
      if (/^[0-9a-fA-F]+$/.test(expectedDigest) && /^[0-9a-fA-F]+$/.test(stripped)) {
        if (constantTimeEqual(expectedDigest.toLowerCase(), stripped.toLowerCase())) {
          return true;
        }
      }
    }
    return false;
  }

  function diagnoseMismatch(opts) {
    var spec = opts.spec;
    var secret = opts.secret;
    var payload = opts.payload;
    var parsed = opts.parsed;
    var rawBytes = opts.rawBytes;
    var diagnostics = [];

    if (parsed.algHint && parsed.algHint !== spec.algo) {
      diagnostics.push(
        "Received signature uses " + parsed.algHint + " prefix, but current algorithm is " + spec.algo + "."
      );
    }

    if (opts.timestampMismatchNote) {
      diagnostics.push(opts.timestampMismatchNote);
    }

    // Check alternate encodings on the same digest bytes
    var formatsToProbe = ["hex", "base64", "base64url"];
    for (var fi = 0; fi < formatsToProbe.length; fi++) {
      var altFmt = formatsToProbe[fi];
      if (altFmt === spec.format) continue;
      var altFormatted = formatDigest(rawBytes, altFmt);
      if (matchesAnyCandidate(altFormatted, altFormatted, parsed.candidates, spec.prefix)) {
        diagnostics.push(
          "Signature matches when encoded as " + altFmt + " instead of " + spec.format + "."
        );
      }
    }

    var variants = [];
    if (payload.indexOf("\r\n") >= 0) {
      variants.push({
        label: "LF (\\n) instead of CRLF (\\r\\n)",
        payload: normalizeLineEndings(payload, "lf")
      });
    } else if (payload.indexOf("\n") >= 0) {
      variants.push({
        label: "CRLF (\\r\\n) instead of LF (\\n)",
        payload: normalizeLineEndings(payload, "crlf")
      });
    }
    if (/(?:\r\n|\n)$/.test(payload)) {
      variants.push({
        label: "trailing newline removed",
        payload: normalizeLineEndings(payload, "trim-end")
      });
    } else {
      variants.push({
        label: "single trailing LF (\\n) appended",
        payload: payload + "\n"
      });
    }

    var checks = variants.map(function (v) {
      var vSpec = buildCanonicalPayload({
        preset: spec.preset,
        payload: v.payload,
        timestamp: spec.timestamp,
        algo: spec.algo,
        format: spec.format,
        prefix: spec.prefix
      });
      return computeHmacBytes({
        secret: secret,
        message: vSpec.canonicalInput,
        algo: vSpec.algo
      }).then(function (bytes) {
        var dig = formatDigest(bytes, vSpec.format);
        var hdr = formatHeaderOutput(vSpec, dig);
        if (matchesAnyCandidate(dig, hdr, parsed.candidates, vSpec.prefix)) {
          diagnostics.push("Signature matches if payload uses " + v.label + ".");
        }
      });
    });

    return Promise.all(checks).then(function () {
      if (!diagnostics.length) {
        diagnostics.push(
          "Verify that the signing secret, exact raw request body bytes, and timestamp match the sender."
        );
      }
      return diagnostics;
    });
  }

  function evaluateWebhookSignature(opts) {
    var presetId = (opts && opts.preset) || "generic";
    var secret = opts && opts.secret != null ? String(opts.secret) : "";
    var payload = opts && opts.payload != null ? String(opts.payload) : "";
    var parsed = parseReceivedSignature(opts && opts.received, presetId);

    var effectiveTimestamp = opts && opts.timestamp;
    var timestampMismatchNote = null;
    if (presetId === "stripe") {
      var hasExplicitTs =
        effectiveTimestamp !== null &&
        effectiveTimestamp !== undefined &&
        String(effectiveTimestamp).trim() !== "";
      if (!hasExplicitTs && parsed.timestamp !== null) {
        effectiveTimestamp = parsed.timestamp;
      } else if (
        hasExplicitTs &&
        parsed.timestamp !== null &&
        Number(effectiveTimestamp) !== parsed.timestamp
      ) {
        timestampMismatchNote =
          "Stripe-Signature header contains t=" +
          parsed.timestamp +
          ", while Timestamp input is " +
          effectiveTimestamp +
          ".";
      }
    }

    var spec;
    try {
      spec = buildCanonicalPayload({
        preset: presetId,
        payload: payload,
        timestamp: effectiveTimestamp,
        algo: opts && opts.algo,
        format: opts && opts.format,
        prefix: opts && opts.prefix
      });
    } catch (e) {
      return Promise.reject(e);
    }

    var payloadInfo = inspectPayloadBytes(payload);
    var timestampCheck =
      spec.timestamp !== null
        ? checkTimestampTolerance(spec.timestamp, opts && opts.nowSec, opts && opts.toleranceSec)
        : null;

    return computeHmacBytes({
      secret: secret,
      message: spec.canonicalInput,
      algo: spec.algo
    }).then(function (rawBytes) {
      var digest = formatDigest(rawBytes, spec.format);
      var headerValue = formatHeaderOutput(spec, digest);
      var fullHeaderLine = spec.headerName + ": " + headerValue;
      var matched = null;
      var diagnostics = [];

      if (parsed.provided) {
        matched = matchesAnyCandidate(digest, headerValue, parsed.candidates, spec.prefix);
        if (!matched) {
          return diagnoseMismatch({
            spec: spec,
            secret: secret,
            payload: payload,
            parsed: parsed,
            rawBytes: rawBytes,
            timestampMismatchNote: timestampMismatchNote
          }).then(function (hints) {
            return {
              preset: spec.preset,
              algo: spec.algo,
              format: spec.format,
              prefix: spec.prefix,
              headerName: spec.headerName,
              headerValue: headerValue,
              fullHeaderLine: fullHeaderLine,
              digest: digest,
              canonicalInput: spec.canonicalInput,
              canonicalBytes: utf8Encode(spec.canonicalInput).length,
              payloadInfo: payloadInfo,
              timestamp: spec.timestamp,
              timestampCheck: timestampCheck,
              verification: {
                provided: true,
                matched: false,
                received: parsed.raw,
                diagnostics: hints
              }
            };
          });
        }
        if (timestampCheck && !timestampCheck.withinTolerance) {
          diagnostics.push(timestampCheck.message);
        }
      }

      return {
        preset: spec.preset,
        algo: spec.algo,
        format: spec.format,
        prefix: spec.prefix,
        headerName: spec.headerName,
        headerValue: headerValue,
        fullHeaderLine: fullHeaderLine,
        digest: digest,
        canonicalInput: spec.canonicalInput,
        canonicalBytes: utf8Encode(spec.canonicalInput).length,
        payloadInfo: payloadInfo,
        timestamp: spec.timestamp,
        timestampCheck: timestampCheck,
        verification: {
          provided: parsed.provided,
          matched: matched,
          received: parsed.raw,
          diagnostics: diagnostics
        }
      };
    });
  }

  return {
    SUPPORTED_ALGOS: SUPPORTED_ALGOS,
    SUPPORTED_FORMATS: SUPPORTED_FORMATS,
    PRESETS: PRESETS,
    utf8Encode: utf8Encode,
    bytesToHex: bytesToHex,
    bytesToBase64: bytesToBase64,
    formatDigest: formatDigest,
    constantTimeEqual: constantTimeEqual,
    inspectPayloadBytes: inspectPayloadBytes,
    normalizeLineEndings: normalizeLineEndings,
    parseReceivedSignature: parseReceivedSignature,
    buildCanonicalPayload: buildCanonicalPayload,
    checkTimestampTolerance: checkTimestampTolerance,
    computeHmacBytes: computeHmacBytes,
    evaluateWebhookSignature: evaluateWebhookSignature
  };
});
