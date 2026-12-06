import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
const lib = require("../hmac/hmac-lib.js");

export async function runHmacTests() {
  // 1. RFC 4231 Test Case 2 (HMAC-SHA256("Jefe", "what do ya want for nothing?"))
  const rfc = await lib.evaluateWebhookSignature({
    preset: "generic",
    algo: "SHA-256",
    format: "hex",
    secret: "Jefe",
    payload: "what do ya want for nothing?",
  });
  assert.equal(
    rfc.digest,
    "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843"
  );

  // 2. Output encodings (hex-upper, base64, base64url)
  const b64 = await lib.evaluateWebhookSignature({
    preset: "generic",
    algo: "SHA-256",
    format: "base64",
    secret: "Jefe",
    payload: "what do ya want for nothing?",
  });
  assert.equal(b64.digest, "W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM=");

  const b64u = await lib.evaluateWebhookSignature({
    preset: "generic",
    algo: "SHA-256",
    format: "base64url",
    secret: "Jefe",
    payload: "what do ya want for nothing?",
  });
  assert.equal(b64u.digest, "W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM");

  // 3. Official GitHub webhook signature test vector
  // Ref: https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries
  const gh = await lib.evaluateWebhookSignature({
    preset: "github",
    secret: "It's a Secret to Everybody",
    payload: "Hello, World!",
    received:
      "X-Hub-Signature-256: sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17",
  });
  assert.equal(
    gh.headerValue,
    "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17"
  );
  assert.equal(gh.verification.provided, true);
  assert.equal(gh.verification.matched, true);

  // 4. Official Slack signing secret test vector
  // Ref: https://api.slack.com/authentication/verifying-requests-from-slack
  const slackBody =
    "token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c";
  const slack = await lib.evaluateWebhookSignature({
    preset: "slack",
    secret: "8f742231b10e8888abcd99yyyzzz85a5",
    timestamp: "1531420618",
    nowSec: 1531420620,
    payload: slackBody,
    received:
      "v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503",
  });
  assert.equal(
    slack.headerValue,
    "v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503"
  );
  assert.equal(slack.verification.matched, true);
  assert.equal(slack.timestampCheck.withinTolerance, true);

  // 5. Stripe multi-signature key rotation + automatic timestamp extraction
  const stripePayload = '{"id":"evt_123","type":"charge.succeeded"}';
  const stripeGen = await lib.evaluateWebhookSignature({
    preset: "stripe",
    secret: "whsec_test_secret_123",
    timestamp: 1700000000,
    nowSec: 1700000050,
    payload: stripePayload,
  });
  const stripeVerify = await lib.evaluateWebhookSignature({
    preset: "stripe",
    secret: "whsec_test_secret_123",
    nowSec: 1700000050,
    payload: stripePayload,
    received: `Stripe-Signature: t=1700000000,v1=0000deadbeef,v1=${stripeGen.digest}`,
  });
  assert.equal(stripeVerify.timestamp, 1700000000);
  assert.equal(stripeVerify.verification.matched, true);
  assert.equal(stripeVerify.timestampCheck.withinTolerance, true);

  // 6. Expired timestamp triggers warning even when signature matches
  const stripeExpired = await lib.evaluateWebhookSignature({
    preset: "stripe",
    secret: "whsec_test_secret_123",
    timestamp: 1700000000,
    nowSec: 1700001000,
    payload: stripePayload,
    received: stripeGen.headerValue,
  });
  assert.equal(stripeExpired.verification.matched, true);
  assert.equal(stripeExpired.timestampCheck.withinTolerance, false);
  assert.equal(stripeExpired.timestampCheck.status, "expired");
  assert.ok(stripeExpired.verification.diagnostics.some((d) => /exceeds 300s/.test(d)));

  // 7. Mismatch diagnostics: CRLF vs LF, trailing newline, encoding mismatch
  const lfPayload = '{\n  "ok": true\n}';
  const lfSig = await lib.evaluateWebhookSignature({
    preset: "github",
    secret: "secret-abc",
    payload: lfPayload,
  });
  const crlfVerify = await lib.evaluateWebhookSignature({
    preset: "github",
    secret: "secret-abc",
    payload: '{\r\n  "ok": true\r\n}',
    received: lfSig.headerValue,
  });
  assert.equal(crlfVerify.verification.matched, false);
  assert.ok(
    crlfVerify.verification.diagnostics.some((d) => /LF \(\\n\) instead of CRLF/.test(d))
  );

  const encodingMismatch = await lib.evaluateWebhookSignature({
    preset: "generic",
    algo: "SHA-256",
    format: "hex",
    secret: "Jefe",
    payload: "what do ya want for nothing?",
    received: "W9zBRr9gdU5qBCQmCJV1x1oAPwidJzmDnexYuWTsOEM=",
  });
  assert.equal(encodingMismatch.verification.matched, false);
  assert.ok(
    encodingMismatch.verification.diagnostics.some((d) => /encoded as base64/.test(d))
  );

  // 8. Helpers: constantTimeEqual, inspectPayloadBytes, normalizeLineEndings
  assert.equal(lib.constantTimeEqual("abc", "abc"), true);
  assert.equal(lib.constantTimeEqual("abc", "abd"), false);
  assert.equal(lib.constantTimeEqual("abc", "abcd"), false);

  const meta = lib.inspectPayloadBytes("a\r\nb\n");
  assert.equal(meta.lineEndings, "Mixed (CRLF + LF)");
  assert.equal(meta.hasTrailingNewline, true);
  assert.equal(lib.normalizeLineEndings("a\r\nb\r\n", "lf"), "a\nb\n");
  assert.equal(lib.normalizeLineEndings("a\nb\r\n", "trim-end"), "a\nb");

  // 9. Validation errors
  await assert.rejects(
    () => lib.evaluateWebhookSignature({ preset: "github", secret: "", payload: "x" }),
    /Signing secret is required/
  );
  await assert.rejects(
    () => lib.evaluateWebhookSignature({ preset: "stripe", secret: "s", payload: "x", timestamp: "" }),
    /requires a Unix timestamp/
  );
  await assert.rejects(
    () => lib.evaluateWebhookSignature({ preset: "slack", secret: "s", payload: "x", timestamp: "abc" }),
    /integer Unix epoch/
  );

  // 10. DOM & app.js wiring check
  await runHmacDomTest();
}

function makeEl(id, initialValue = "") {
  const listeners = {};
  const attrs = {};
  return {
    id,
    value: initialValue,
    type: id === "secret" ? "password" : "text",
    disabled: false,
    hidden: false,
    textContent: "",
    innerHTML: "",
    className: "",
    focus() {},
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] ?? null; },
    addEventListener(type, fn) {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    dispatch(type) {
      return Promise.all((listeners[type] || []).map((fn) => fn({ type, target: this })));
    },
  };
}

export async function runHmacDomTest() {
  const ids = [
    "preset", "algo", "format", "prefix", "secret", "toggleSecret",
    "timestampWrap", "timestamp", "useNow", "received", "payload",
    "payloadMeta", "toLf", "trimTail", "run", "copyHeader", "copySig",
    "copyCurl", "loadSample", "clear", "status", "diagBox", "diagList",
    "cards", "output",
  ];
  const els = Object.fromEntries(ids.map((id) => [id, makeEl(id)]));
  els.preset.value = "github";
  els.algo.value = "SHA-256";
  els.format.value = "hex";
  els.timestampWrap.hidden = true;
  els.diagBox.hidden = true;

  let copiedText = "";
  const win = {
    RMKR: {
      setStatus(el, msg, kind) {
        el.textContent = msg || "";
        el.className = "status" + (kind ? " " + kind : "");
      },
      copy(txt) {
        copiedText = txt;
        return Promise.resolve();
      },
    },
    crypto: globalThis.crypto,
    TextEncoder,
    Uint8Array,
    btoa: globalThis.btoa,
    Math,
    Date,
    Number,
    String,
    Promise,
    Error,
  };
  win.window = win;
  win.globalThis = win;
  win.document = {
    readyState: "complete",
    getElementById: (id) => els[id] || null,
    addEventListener() {},
  };

  const libSrc = fs.readFileSync(path.join(rootDir, "hmac/hmac-lib.js"), "utf8");
  const appSrc = fs.readFileSync(path.join(rootDir, "hmac/app.js"), "utf8");
  const ctx = vm.createContext(win);
  vm.runInContext(libSrc, ctx);
  vm.runInContext(appSrc, ctx);

  // Initial loadSampleForPreset('github') runs asynchronously; wait one microtask turn
  await new Promise((r) => setTimeout(r, 30));
  assert.match(els.status.textContent, /Signature verified locally/);
  assert.match(els.cards.innerHTML, /MATCHED/);
  assert.equal(els.diagBox.hidden, true);

  // Toggle secret visibility
  await els.toggleSecret.dispatch("click");
  assert.equal(els.secret.type, "text");
  assert.equal(els.toggleSecret.getAttribute("aria-pressed"), "true");

  // Switch to Stripe preset -> reveals timestamp input and disables generic selectors
  els.preset.value = "stripe";
  await els.preset.dispatch("change");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(els.timestampWrap.hidden, false);
  assert.equal(els.algo.disabled, true);
  assert.match(els.status.textContent, /Signature mismatch/);
  assert.equal(els.diagBox.hidden, false);

  // Load sample for Stripe and verify copy header works
  await els.loadSample.dispatch("click");
  await new Promise((r) => setTimeout(r, 30));
  assert.match(els.cards.innerHTML, /MATCHED/);
  await els.copyHeader.dispatch("click");
  assert.match(copiedText, /^Stripe-Signature: t=/);
}

if (process.env.NODE_TEST_CONTEXT) {
  const { default: test } = await import("node:test");
  test("hmac-lib", async () => {
    await runHmacTests();
  });
}

const isDirect = process.argv[1] && process.argv[1].endsWith("hmac-lib.test.mjs");
if (isDirect) {
  await runHmacTests();
  console.log("hmac-lib.test: OK");
}
