import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const site = require("../assets/site.js");

export function runPaletteTests() {
  const catalog = site.buildPaletteCatalog();
  assert.ok(catalog.length >= 60, "expected tools, site pages, and games in palette catalog");

  const ids = new Set();
  for (const item of catalog) {
    assert.ok(item.id && typeof item.id === "string", "item must have id");
    assert.ok(!ids.has(item.id), `duplicate palette id "${item.id}"`);
    ids.add(item.id);
    assert.ok(item.name && typeof item.name === "string", `${item.id}: missing name`);
    assert.ok(item.href && typeof item.href === "string", `${item.id}: missing href`);

    const target = item.href.endsWith(".html")
      ? path.join(root, item.href)
      : path.join(root, item.href, "index.html");
    assert.ok(fs.existsSync(target), `${item.id}: missing target file ${target}`);
  }

  // Ensure every listed game directory (except unlisted quiz) is represented in the palette
  const gameDirs = fs
    .readdirSync(path.join(root, "games"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== "quiz")
    .map((d) => d.name);
  for (const dir of gameDirs) {
    assert.ok(ids.has(dir), `games/${dir}/ missing from palette catalog`);
  }

  // Empty query returns full catalog in order
  const all = site.searchPaletteItems(catalog, "   ");
  assert.equal(all.length, catalog.length);
  assert.equal(all[0].id, catalog[0].id);

  // Exact ID and name matches rank first
  assert.equal(site.searchPaletteItems(catalog, "jwt")[0].id, "jwt");
  assert.equal(site.searchPaletteItems(catalog, "lumen")[0].id, "lumen");
  assert.equal(site.searchPaletteItems(catalog, "cidr")[0].id, "cidr");
  assert.equal(site.searchPaletteItems(catalog, "PROFILE")[0].id, "profile");

  // Keyword alias matching
  assert.equal(site.searchPaletteItems(catalog, "base64")[0].id, "encode");
  assert.equal(site.searchPaletteItems(catalog, "arm")[0].id, "azure-id");
  assert.equal(site.searchPaletteItems(catalog, "subnet")[0].id, "cidr");
  assert.equal(site.searchPaletteItems(catalog, "stroop")[0].id, "colors");

  // Multi-token AND matching
  const yamlHits = site.searchPaletteItems(catalog, "yaml json");
  assert.ok(yamlHits.length >= 1);
  assert.equal(yamlHits[0].id, "yaml");

  // Limit and empty match handling
  assert.equal(site.searchPaletteItems(catalog, "", 5).length, 5);
  assert.deepEqual(site.searchPaletteItems(catalog, "zzznonexistenttoolxyz"), []);

  // Runtime DOM + keyboard interaction test via vm
  runDomPaletteTest();
}

function makeMockElement(tag, doc) {
  const listeners = new Map();
  const attrs = new Map();
  const classes = new Set();
  const children = [];
  let _innerHTML = "";
  const el = {
    tagName: tag.toUpperCase(),
    id: "",
    value: "",
    hidden: false,
    textContent: "",
    dataset: {},
    parentNode: null,
    children,
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      contains(c) { return classes.has(c); },
      toggle(c, force) {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) classes.add(c);
        else classes.delete(c);
      }
    },
    set className(v) {
      classes.clear();
      String(v || "").split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
    },
    get className() { return [...classes].join(" "); },
    setAttribute(k, v) {
      attrs.set(k, String(v));
      if (k === "id") el.id = String(v);
    },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent(evt) {
      const event = Object.assign({ preventDefault() {}, target: el }, evt);
      for (const fn of listeners.get(event.type) || []) fn(event);
    },
    focus() { doc.activeElement = el; },
    appendChild(child) {
      if (child.parentNode && child.parentNode !== el) {
        const oldIdx = child.parentNode.children.indexOf(child);
        if (oldIdx !== -1) child.parentNode.children.splice(oldIdx, 1);
      }
      child.parentNode = el;
      children.push(child);
      doc._registerTree(child);
      return child;
    },
    insertBefore(child, ref) {
      if (child.parentNode) {
        const oldIdx = child.parentNode.children.indexOf(child);
        if (oldIdx !== -1) child.parentNode.children.splice(oldIdx, 1);
      }
      child.parentNode = el;
      const idx = children.indexOf(ref);
      if (idx === -1) children.push(child);
      else children.splice(idx, 0, child);
      doc._registerTree(child);
      return child;
    },
    get firstChild() { return children[0] || null; },
    contains(other) {
      if (other === el) return true;
      return children.some((c) => c.contains(other));
    },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        for (const c of node.children) {
          if (
            (sel === ".palette-item" && c.classList.contains("palette-item")) ||
            (sel === "a.palette-item" && c.tagName === "A" && c.classList.contains("palette-item")) ||
            (sel === ".nav-menu[open]" && c.classList.contains("nav-menu") && c.getAttribute("open") !== null) ||
            (sel === "main" && c.tagName === "MAIN") ||
            (sel === ".site-footer" && c.classList.contains("site-footer"))
          ) {
            out.push(c);
          }
          walk(c);
        }
      };
      walk(el);
      return out;
    },
    set innerHTML(html) {
      _innerHTML = String(html);
      children.length = 0;
      // Minimal parser for palette & nav elements needed in runtime checks
      if (_innerHTML.includes('id="rmkr-palette-open"')) {
        const btn = makeMockElement("button", doc);
        btn.id = "rmkr-palette-open";
        btn.setAttribute("id", "rmkr-palette-open");
        btn.parentNode = el;
        children.push(btn);
        doc._registerTree(btn);
      }
      if (_innerHTML.includes('id="rmkr-palette-input"')) {
        const input = makeMockElement("input", doc);
        input.id = "rmkr-palette-input";
        const list = makeMockElement("div", doc);
        list.id = "rmkr-palette-list";
        const count = makeMockElement("span", doc);
        count.id = "rmkr-palette-count";
        const closeBtn = makeMockElement("button", doc);
        closeBtn.id = "rmkr-palette-close";
        [input, list, count, closeBtn].forEach((node) => {
          node.parentNode = el;
          children.push(node);
          doc._registerTree(node);
        });
      }
      if (_innerHTML.includes('class="palette-item')) {
        const itemRe = /<a class="palette-item([^"]*)" id="([^"]+)" role="option" aria-selected="([^"]+)" href="([^"]+)">/g;
        let m;
        while ((m = itemRe.exec(_innerHTML))) {
          const a = makeMockElement("a", doc);
          a.className = "palette-item" + m[1];
          a.id = m[2];
          a.setAttribute("aria-selected", m[3]);
          a.setAttribute("href", m[4]);
          a.parentNode = el;
          children.push(a);
          doc._registerTree(a);
        }
      }
    },
    get innerHTML() { return _innerHTML; }
  };
  return el;
}

function runDomPaletteTest() {
  const docListeners = new Map();
  const byId = new Map();
  const doc = {
    readyState: "complete",
    activeElement: null,
    _registerTree(node) {
      if (node.id) byId.set(node.id, node);
      for (const c of node.children || []) doc._registerTree(c);
    },
    createElement(tag) { return makeMockElement(tag, doc); },
    getElementById(id) { return byId.get(id) || null; },
    querySelector(sel) { return doc.body.querySelector(sel); },
    querySelectorAll(sel) { return doc.body.querySelectorAll(sel); },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    dispatchKeydown(opts) {
      const evt = Object.assign({ type: "keydown", preventDefault() {} }, opts);
      for (const fn of docListeners.get("keydown") || []) fn(evt);
    }
  };
  doc.body = makeMockElement("body", doc);
  doc.body.setAttribute("data-root", "../");
  doc.body.dataset.tool = "jwt";

  const mainEl = makeMockElement("main", doc);
  mainEl.id = "main";
  doc.body.appendChild(mainEl);

  const triggerBefore = makeMockElement("button", doc);
  triggerBefore.id = "prev-focus";
  doc.activeElement = triggerBefore;

  const loc = { pathname: "/jwt/", href: "https://rmkr-dev.github.io/jwt/" };
  const sandbox = {
    window: null,
    document: doc,
    location: loc,
    navigator: { platform: "Win32" },
    localStorage: { getItem: () => null, setItem: () => {} },
    TextEncoder,
    setTimeout,
    URL
  };
  sandbox.window = sandbox;

  const src = fs.readFileSync(path.join(root, "assets/site.js"), "utf8");
  vm.runInNewContext(src, sandbox);

  const openBtn = doc.getElementById("rmkr-palette-open");
  assert.ok(openBtn, "header search button must be injected");

  // Open via Ctrl+K
  doc.dispatchKeydown({ key: "k", ctrlKey: true, altKey: false, shiftKey: false });
  const backdrop = doc.getElementById("rmkr-palette");
  const input = doc.getElementById("rmkr-palette-input");
  const list = doc.getElementById("rmkr-palette-list");
  assert.equal(backdrop.hidden, false);
  assert.equal(doc.activeElement, input);
  assert.ok(doc.body.classList.contains("palette-open"));
  assert.ok(list.innerHTML.includes("palette-cur"), "current tool badge should render for jwt");

  // Filter for "json" (matches multiple tools) and test ArrowDown + ArrowUp
  input.value = "json";
  input.dispatchEvent({ type: "input" });
  const rendered = list.querySelectorAll(".palette-item");
  assert.ok(rendered.length >= 2, "expected multiple json results");
  assert.equal(rendered[0].getAttribute("aria-selected"), "true");

  input.dispatchEvent({ type: "keydown", key: "ArrowDown" });
  assert.equal(rendered[0].getAttribute("aria-selected"), "false");
  assert.equal(rendered[1].getAttribute("aria-selected"), "true");
  assert.equal(input.getAttribute("aria-activedescendant"), rendered[1].id);

  // Escape closes and restores focus
  input.dispatchEvent({ type: "keydown", key: "Escape" });
  assert.equal(backdrop.hidden, true);
  assert.equal(doc.activeElement, triggerBefore);

  // Re-open, search "lumen", and press Enter to navigate with ../ prefix
  doc.dispatchKeydown({ key: "k", ctrlKey: true, altKey: false, shiftKey: false });
  input.value = "lumen";
  input.dispatchEvent({ type: "input" });
  input.dispatchEvent({ type: "keydown", key: "Enter" });
  assert.equal(loc.href, "../games/lumen/");
}

const isDirect = process.argv[1] && process.argv[1].endsWith("palette.test.mjs");
if (isDirect) {
  runPaletteTests();
  console.log("palette.test: OK");
}
