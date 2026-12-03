(function (root) {
  var CATS = ["Transform", "Security", "Time", "Data", "Design", "Dev helpers", "AI", "Focus Games"];

  var TOOLS = [
    { id: "transform", path: "transform/", name: "Payload Knife", blurb: "Pretty/minify JSON, JSON to CSV, and cURL to fetch.", cat: "Transform" },
    { id: "yaml", path: "yaml/", name: "YAML ↔ JSON", blurb: "Convert YAML and JSON, then pretty-print or minify.", cat: "Transform" },
    { id: "csv", path: "csv/", name: "CSV Convert", blurb: "CSV to JSON or YAML, and JSON arrays back to CSV.", cat: "Transform" },
    { id: "xml", path: "xml/", name: "XML ↔ JSON", blurb: "Turn XML into JSON and JSON back into XML.", cat: "Transform" },
    { id: "toml", path: "toml/", name: "TOML ↔ JSON", blurb: "Parse and emit common TOML documents.", cat: "Transform" },
    { id: "encode", path: "encode/", name: "Encode / Decode", blurb: "Base64, URL, and HTML entity encode or decode.", cat: "Transform" },
    { id: "env", path: "env/", name: ".env ↔ JSON", blurb: "Convert dotenv files to JSON and back.", cat: "Transform" },
    { id: "query", path: "query/", name: "Query ↔ JSON", blurb: "Parse and build URL query strings.", cat: "Transform" },
    { id: "headers", path: "headers/", name: "Headers Parser", blurb: "Turn raw HTTP headers into JSON.", cat: "Transform" },
    { id: "jwt", path: "jwt/", name: "JWT Debugger", blurb: "Decode JWT header and payload locally.", cat: "Security" },
    { id: "hash", path: "hash/", name: "Hash Lab", blurb: "SHA-256, SHA-1, and MD5 hashes in the browser.", cat: "Security" },
    { id: "uuid", path: "uuid/", name: "UUID Generator", blurb: "Create v4 UUIDs in bulk and copy them.", cat: "Security" },
    { id: "cert", path: "cert/", name: "PEM / SSH Viewer", blurb: "Inspect PEM blocks and SSH key fingerprints.", cat: "Security" },
    { id: "cidr", path: "cidr/", name: "CIDR Calculator", blurb: "Network, broadcast, mask, and host range from an IPv4 CIDR.", cat: "Security" },
    { id: "azure-id", path: "azure-id/", name: "Azure Resource ID", blurb: "Split subscription, resource group, type, and name from an ARM ID.", cat: "Security" },
    { id: "time", path: "time/", name: "Time Overlay", blurb: "Compare working hours across time zones.", cat: "Time" },
    { id: "timestamp", path: "timestamp/", name: "Unix Timestamp", blurb: "Convert Unix time to human dates and back.", cat: "Time" },
    { id: "cron", path: "cron/", name: "Cron Explainer", blurb: "Read cron expressions and preview next runs.", cat: "Time" },
    { id: "md", path: "md/", name: "Markdown Viewer", blurb: "Preview Markdown and export a PDF.", cat: "Data" },
    { id: "diff", path: "diff/", name: "Payload Diff", blurb: "Compare two texts or JSON payloads side by side.", cat: "Data" },
    { id: "mock", path: "mock/", name: "Mock Generator", blurb: "Build sample JSON records from field names.", cat: "Data" },
    { id: "json-schema", path: "json-schema/", name: "JSON Schema Studio", blurb: "Infer a schema and visualize JSON structure.", cat: "Data" },
    { id: "regex", path: "regex/", name: "Regex Tester", blurb: "Test patterns, groups, and replacements live.", cat: "Data" },
    { id: "sql", path: "sql/", name: "SQL Formatter", blurb: "Pretty-print common SQL statements.", cat: "Data" },
    { id: "table", path: "table/", name: "Markdown Table", blurb: "Turn CSV or TSV into a Markdown table.", cat: "Data" },
    { id: "draw", path: "draw/", name: "Architect Draw", blurb: "Sketch diagrams on a local whiteboard.", cat: "Design" },
    { id: "color", path: "color/", name: "Color Converter", blurb: "Convert hex, RGB, and HSL with a live swatch.", cat: "Design" },
    { id: "qr", path: "qr/", name: "QR Code", blurb: "Generate a QR code from any text.", cat: "Design" },
    { id: "lorem", path: "lorem/", name: "Sample Data", blurb: "Lorem text, names, and fake records.", cat: "Design" },
    { id: "slug", path: "slug/", name: "Slugify", blurb: "Make URL-safe slugs from titles.", cat: "Design" },
    { id: "roadmap", path: "roadmap/", name: "Roadmap Planner", blurb: "Plan quarters and keep the board in this browser.", cat: "Dev helpers" },
    { id: "collab", path: "collab/", name: "Collab Pad", blurb: "Peer-to-peer scratch pad for a shared session.", cat: "Dev helpers" },
    { id: "base", path: "base/", name: "Number Base", blurb: "Convert between binary, octal, decimal, and hex.", cat: "Dev helpers" },
    { id: "stats", path: "stats/", name: "Local Stats", blurb: "See tool opens stored only in this browser.", cat: "Dev helpers" },
    { id: "skillbook", path: "skillbook/", name: "Skillbook", blurb: "Reusable skills for Copilot, Claude Code, and Codex.", cat: "AI" },
    { id: "promptbook", path: "promptbook/", name: "Promptbook", blurb: "Ready-to-paste prompts for the same three tools.", cat: "AI" },
    { id: "games", path: "games/", name: "Games Hub", blurb: "Open the hub for every simple focus game in one place.", cat: "Focus Games" }
  ];

  var SITE_PAGES = [
    { id: "home", href: "index.html", name: "Toolkit Home", blurb: "Browse all developer tools by category.", cat: "Site" },
    { id: "profile", href: "profile.html", name: "Profile", blurb: "Experience, skills, and education for Ramkumar Ethiraj.", cat: "Site" },
    { id: "ai", path: "ai/", name: "AI Hub", blurb: "Overview and targets for Skillbook and Promptbook.", cat: "AI" }
  ];

  var GAMES = [
    { id: "memory", path: "games/memory/", name: "Memory Match", blurb: "Flip cards on a 4x4 board and find matching pairs.", cat: "Focus Games" },
    { id: "sequence", path: "games/sequence/", name: "Sequence Recall", blurb: "Watch the pads light up, then tap the pattern back.", cat: "Focus Games" },
    { id: "numbers", path: "games/numbers/", name: "Number Slide", blurb: "Classic 15-puzzle on a 4x4 grid.", cat: "Focus Games" },
    { id: "words", path: "games/words/", name: "Word Scramble", blurb: "Unscramble a common English word and build a streak.", cat: "Focus Games" },
    { id: "reaction", path: "games/reaction/", name: "Reaction Tap", blurb: "Wait for gold, then tap for your best average ms.", cat: "Focus Games" },
    { id: "order", path: "games/order/", name: "Tap Order", blurb: "Tap numbers 1-9 in order on a 3x3 grid.", cat: "Focus Games" },
    { id: "colors", path: "games/colors/", name: "Color Clash", blurb: "Tap the ink color, not the written color word.", cat: "Focus Games" },
    { id: "odd", path: "games/odd/", name: "Odd One Out", blurb: "Spot the one tile that differs in shape or color.", cat: "Focus Games" },
    { id: "higher", path: "games/higher/", name: "Higher or Lower", blurb: "Guess if the next number from 1-99 is higher or lower.", cat: "Focus Games" },
    { id: "math", path: "games/math/", name: "Quick Math", blurb: "Mental arithmetic sprint with four choices.", cat: "Focus Games" },
    { id: "find", path: "games/find/", name: "Find Number", blurb: "Spot the target number inside a 4x4 grid.", cat: "Focus Games" },
    { id: "pop", path: "games/pop/", name: "Pop Light", blurb: "Tap the gold cell on a 3x3 grid before it fades.", cat: "Focus Games" },
    { id: "sum", path: "games/sum/", name: "Sum Pair", blurb: "Tap the pair of numbers that adds up to the target.", cat: "Focus Games" },
    { id: "missing", path: "games/missing/", name: "Missing Number", blurb: "Fill the blank in a short number sequence.", cat: "Focus Games" },
    { id: "even", path: "games/even/", name: "Even or Odd", blurb: "Decide whether a number from 1-99 is even or odd.", cat: "Focus Games" },
    { id: "dots", path: "games/dots/", name: "Count the Dots", blurb: "Count briefly flashed dots as speed increases.", cat: "Focus Games" },
    { id: "arrow", path: "games/arrow/", name: "Middle Arrow", blurb: "Tap the direction of the center arrow and ignore flankers.", cat: "Focus Games" },
    { id: "same", path: "games/same/", name: "Same as Last", blurb: "Match whether each shape equals the previous shape.", cat: "Focus Games" },
    { id: "recall", path: "games/recall/", name: "Light Recall", blurb: "Recall which grid cells flashed gold.", cat: "Focus Games" },
    { id: "stop", path: "games/stop/", name: "Go Stop", blurb: "Tap on gold GO signals and hold still on STOP.", cat: "Focus Games" },
    { id: "turn", path: "games/turn/", name: "Turned or Flipped", blurb: "Judge whether the probe shape is rotated or mirrored.", cat: "Focus Games" },
    { id: "change", path: "games/change/", name: "Spot the Change", blurb: "Tap the one shape that changed after a blink.", cat: "Focus Games" },
    { id: "more", path: "games/more/", name: "More Dots", blurb: "Pick Left, Equal, or Right for the larger dot group.", cat: "Focus Games" },
    { id: "glow", path: "games/glow/", name: "Glow Grid", blurb: "12-level lights-out puzzle from 3x3 to 5x5.", cat: "Focus Games" },
    { id: "echo", path: "games/echo/", name: "Echo Path", blurb: "Watch an adjacent path light up, then trace it back.", cat: "Focus Games" },
    { id: "forge", path: "games/forge/", name: "Number Forge", blurb: "Combine tiles with + - x / to reach the target.", cat: "Focus Games" },
    { id: "circuit", path: "games/circuit/", name: "Circuit Link", blurb: "Rotate wire tiles so every lamp links to the core.", cat: "Focus Games" },
    { id: "lumen", path: "games/lumen/", name: "Lumen", blurb: "Steer RGB lasers with mirrors and splitters across 19 levels.", cat: "Focus Games" }
  ];

  var TOOL_KEYWORDS = {
    transform: "json pretty minify csv curl fetch",
    yaml: "yml config",
    encode: "base64 url html entity escape",
    env: "dotenv",
    headers: "http request response cookies",
    jwt: "json web token jwks bearer auth claims",
    hash: "sha256 sha1 md5 checksum digest",
    uuid: "guid v4",
    cert: "pem ssh x509 tls ssl certificate fingerprint",
    cidr: "ip ipv4 subnet netmask broadcast",
    "azure-id": "arm resource group subscription",
    time: "timezone tz utc meeting",
    timestamp: "epoch unix ms date",
    cron: "schedule expression",
    md: "markdown preview pdf",
    diff: "compare patch",
    "json-schema": "schema infer tree",
    regex: "regexp pattern match",
    base: "binary hex octal decimal radix",
    collab: "p2p webrtc share scratchpad",
    skillbook: "copilot claude codex instructions",
    promptbook: "copilot claude codex prompts",
    games: "focus brain puzzle",
    numbers: "15 puzzle tile",
    colors: "stroop",
    sequence: "simon",
    glow: "lights out",
    home: "catalog toolkit index",
    profile: "resume bio experience",
    ai: "copilot claude codex"
  };

  function buildPaletteCatalog() {
    var out = [];
    TOOLS.forEach(function (t) {
      out.push({
        id: t.id,
        href: t.path,
        name: t.name,
        blurb: t.blurb,
        cat: t.cat,
        keywords: TOOL_KEYWORDS[t.id] || "",
        kind: "tool"
      });
    });
    SITE_PAGES.forEach(function (p) {
      out.push({
        id: p.id,
        href: p.href || p.path,
        name: p.name,
        blurb: p.blurb,
        cat: p.cat,
        keywords: TOOL_KEYWORDS[p.id] || "",
        kind: "page"
      });
    });
    GAMES.forEach(function (g) {
      out.push({
        id: g.id,
        href: g.path,
        name: g.name,
        blurb: g.blurb,
        cat: g.cat,
        keywords: TOOL_KEYWORDS[g.id] || "",
        kind: "game"
      });
    });
    return out;
  }

  function scorePaletteItem(item, tokens, fullQuery) {
    var nameLower = item.name.toLowerCase();
    var idLower = item.id.toLowerCase();
    var catLower = item.cat.toLowerCase();
    var blurbLower = item.blurb.toLowerCase();
    var kwLower = (item.keywords || "").toLowerCase();
    var haystack = nameLower + " " + idLower + " " + catLower + " " + blurbLower + " " + kwLower;

    for (var i = 0; i < tokens.length; i++) {
      if (haystack.indexOf(tokens[i]) === -1) return -1;
    }
    if (!tokens.length) return 0;

    var score = 0;
    if (idLower === fullQuery || nameLower === fullQuery) score += 1000;
    else if (nameLower.indexOf(fullQuery) === 0) score += 500;
    else if ((" " + nameLower).indexOf(" " + fullQuery) !== -1) score += 320;
    else if (nameLower.indexOf(fullQuery) !== -1) score += 220;
    else if (idLower.indexOf(fullQuery) !== -1) score += 180;

    for (var j = 0; j < tokens.length; j++) {
      var tok = tokens[j];
      if (nameLower.indexOf(tok) !== -1) score += 40;
      if (idLower.indexOf(tok) !== -1) score += 25;
      if (kwLower.indexOf(tok) !== -1) score += 18;
      if (catLower.indexOf(tok) !== -1) score += 10;
      if (blurbLower.indexOf(tok) !== -1) score += 6;
    }

    if (item.kind === "tool" || item.kind === "page") score += 4;
    return score;
  }

  function searchPaletteItems(items, query, limit) {
    var normalized = String(query || "").trim().toLowerCase();
    var tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];
    if (!tokens.length) {
      return typeof limit === "number" ? items.slice(0, limit) : items.slice();
    }

    var scored = [];
    for (var i = 0; i < items.length; i++) {
      var s = scorePaletteItem(items[i], tokens, normalized);
      if (s >= 0) scored.push({ item: items[i], score: s, index: i });
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });

    var res = scored.map(function (entry) { return entry.item; });
    return typeof limit === "number" ? res.slice(0, limit) : res;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rootPrefix() {
    var body = document.body;
    if (body && body.getAttribute("data-root") !== null) {
      return body.getAttribute("data-root");
    }
    var path = (location.pathname || "").replace(/\\/g, "/");
    path = path.replace(/\/index\.html$/i, "/").replace(/\/+$/, "") || "/";
    if (path === "/" || path === "") return "";
    var parts = path.split("/").filter(Boolean);
    if (!parts.length) return "";
    return new Array(parts.length + 1).join("../");
  }

  function currentTool() {
    if (document.body && document.body.dataset.tool) return document.body.dataset.tool;
    var m = (location.pathname || "").match(/\/([a-z0-9-]+)\/?(?:index\.html)?$/i);
    return m ? m[1] : "home";
  }

  function iconSvg() {
    return '<svg class="brand-mark" viewBox="0 0 512 512" aria-hidden="true"><path fill="#FFC300" d="M0 64C0 28.7 28.7 0 64 0H224V128c0 17.7 14.3 32 32 32H384V288H216c-13.3 0-24 10.7-24 24s10.7 24 24 24H384V448c0 35.3-28.7 64-64 64H64c-35.3 0-64-28.7-64-64V64zm384 64H256V0L384 128z"/></svg>';
  }

  function shortcutLabel() {
    var plat = (typeof navigator !== "undefined" && (navigator.platform || navigator.userAgent)) || "";
    return /Mac|iPhone|iPad|iPod/i.test(plat) ? "⌘K" : "Ctrl K";
  }

  function buildNav(prefix, toolId) {
    var groups = CATS.map(function (cat) {
      var links = TOOLS.filter(function (t) { return t.cat === cat; }).map(function (t) {
        var cur = t.id === toolId ? ' aria-current="page"' : "";
        return '<a href="' + prefix + t.path + '"' + cur + ">" + t.name + "</a>";
      }).join("");
      return '<div class="nav-group"><h3>' + cat + "</h3>" + links + "</div>";
    }).join("");

    return (
      '<a class="skip-link" href="#main">Skip to content</a>' +
      '<header class="site-header">' +
        '<div class="site-header-inner">' +
          '<a class="brand" href="' + prefix + 'index.html">' + iconSvg() +
            '<span class=\"brand-name\">Ramkumar\'s <span>Toolkit</span></span></a>' +
          '<nav class="site-nav" aria-label="Primary">' +
            '<a class="nav-link" href="' + prefix + 'index.html">Home</a>' +
            '<details class="nav-menu">' +
              '<summary class="nav-btn">Tools</summary>' +
              '<div class="nav-panel">' + groups + "</div>" +
            "</details>" +
            '<button type="button" class="nav-btn nav-search-btn" id="rmkr-palette-open" aria-haspopup="dialog" aria-label="Search tools and games (' + shortcutLabel() + ')">' +
              '<span>Search</span><kbd class="nav-kbd" aria-hidden="true">' + shortcutLabel() + '</kbd>' +
            '</button>' +
            '<a class="nav-link" href="' + prefix + 'profile.html">Profile</a>' +
          "</nav>" +
        "</div>" +
      "</header>"
    );
  }

  function year() {
    return String(new Date().getFullYear());
  }

  function injectChrome() {
    var prefix = rootPrefix();
    var toolId = currentTool();
    var header = document.createElement("div");
    header.innerHTML = buildNav(prefix, toolId);
    while (header.firstChild) {
      document.body.insertBefore(header.firstChild, document.body.firstChild);
    }
    if (!document.querySelector("main") && !document.getElementById("main")) {
      var first = document.querySelector(".wrap, .page-main, body > header + *");
      if (first) first.id = "main";
    } else {
      var main = document.querySelector("main") || document.getElementById("main");
      if (main && !main.id) main.id = "main";
    }
    if (!document.querySelector(".site-footer")) {
      var footer = document.createElement("footer");
      footer.className = "site-footer";
      footer.innerHTML = "&copy; " + year() + " // RMKR-DEV.GITHUB.IO";
      document.body.appendChild(footer);
    }
  }

  function bumpLocalStat() {
    try {
      var id = currentTool();
      var key = "rmkr-stat-" + id;
      var n = parseInt(localStorage.getItem(key) || "0", 10) || 0;
      localStorage.setItem(key, String(n + 1));
    } catch (e) { /* private mode */ }
  }

  function closeMenus() {
    document.querySelectorAll(".nav-menu[open]").forEach(function (d) {
      d.removeAttribute("open");
    });
  }

  function closeMenusOnClick() {
    document.addEventListener("click", function (e) {
      document.querySelectorAll(".nav-menu[open]").forEach(function (d) {
        if (!d.contains(e.target)) d.removeAttribute("open");
      });
    });
  }

  function initPalette() {
    var catalog = buildPaletteCatalog();
    var backdrop = null;
    var input = null;
    var list = null;
    var countEl = null;
    var closeBtn = null;
    var results = [];
    var activeIndex = 0;
    var lastFocused = null;

    function ensureDom() {
      if (backdrop) return;
      backdrop = document.createElement("div");
      backdrop.className = "palette-backdrop";
      backdrop.id = "rmkr-palette";
      backdrop.hidden = true;
      backdrop.innerHTML =
        '<div class="palette-dialog" role="dialog" aria-modal="true" aria-labelledby="rmkr-palette-title">' +
          '<div class="palette-head">' +
            '<h2 id="rmkr-palette-title" class="sr-only">Jump to tool, game, or page</h2>' +
            '<input id="rmkr-palette-input" class="palette-input" type="search" ' +
              'role="combobox" aria-autocomplete="list" aria-expanded="true" ' +
              'aria-controls="rmkr-palette-list" aria-label="Search tools, games, and pages" ' +
              'placeholder="Jump to any tool, game, or page..." autocomplete="off" spellcheck="false">' +
            '<button type="button" class="btn btn-ghost palette-close" id="rmkr-palette-close" aria-label="Close search">Esc</button>' +
          '</div>' +
          '<div id="rmkr-palette-list" class="palette-list" role="listbox" aria-label="Search results"></div>' +
          '<div class="palette-foot">' +
            '<span id="rmkr-palette-count" aria-live="polite"></span>' +
            '<span class="palette-hints" aria-hidden="true">↑↓ navigate · ↵ open · Esc close</span>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);

      input = document.getElementById("rmkr-palette-input");
      list = document.getElementById("rmkr-palette-list");
      countEl = document.getElementById("rmkr-palette-count");
      closeBtn = document.getElementById("rmkr-palette-close");

      backdrop.addEventListener("click", function (e) {
        if (e.target === backdrop) closePalette();
      });
      closeBtn.addEventListener("click", closePalette);

      input.addEventListener("input", function () {
        activeIndex = 0;
        renderList();
      });

      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (results.length) moveSelection((activeIndex + 1) % results.length);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (results.length) moveSelection((activeIndex - 1 + results.length) % results.length);
        } else if (e.key === "Enter") {
          if (results.length && results[activeIndex]) {
            e.preventDefault();
            navigateTo(results[activeIndex]);
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          closePalette();
        }
      });

      backdrop.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          e.preventDefault();
          closePalette();
        } else if (e.key === "Tab") {
          var focusables = [input, closeBtn].concat(
            Array.prototype.slice.call(list.querySelectorAll("a.palette-item"))
          );
          if (!focusables.length) return;
          var idx = focusables.indexOf(document.activeElement);
          if (e.shiftKey && (idx <= 0)) {
            e.preventDefault();
            focusables[focusables.length - 1].focus();
          } else if (!e.shiftKey && (idx === -1 || idx === focusables.length - 1)) {
            e.preventDefault();
            focusables[0].focus();
          }
        }
      });
    }

    function navigateTo(item) {
      var prefix = rootPrefix();
      closePalette(true);
      location.href = prefix + item.href;
    }

    function moveSelection(nextIdx) {
      activeIndex = nextIdx;
      var items = list.querySelectorAll(".palette-item");
      for (var i = 0; i < items.length; i++) {
        var isSel = i === activeIndex;
        items[i].classList.toggle("is-active", isSel);
        items[i].setAttribute("aria-selected", isSel ? "true" : "false");
      }
      var activeEl = items[activeIndex];
      if (activeEl) {
        input.setAttribute("aria-activedescendant", activeEl.id);
        if (typeof activeEl.scrollIntoView === "function") {
          activeEl.scrollIntoView({ block: "nearest" });
        }
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    function renderList() {
      var prefix = rootPrefix();
      var toolId = currentTool();
      var query = input ? input.value : "";
      results = searchPaletteItems(catalog, query);

      if (!results.length) {
        list.innerHTML = '<div class="palette-empty">No matching tools, games, or pages.</div>';
        countEl.textContent = "0 results";
        input.removeAttribute("aria-activedescendant");
        return;
      }

      if (activeIndex >= results.length) activeIndex = 0;
      list.innerHTML = results.map(function (item, idx) {
        var optId = "rmkr-pal-opt-" + idx;
        var isActive = idx === activeIndex;
        var isCurrent = item.id === toolId;
        var curBadge = isCurrent ? '<span class="palette-cur">Current</span>' : "";
        return (
          '<a class="palette-item' + (isActive ? " is-active" : "") + '" ' +
            'id="' + optId + '" role="option" aria-selected="' + (isActive ? "true" : "false") + '" ' +
            'href="' + escapeHtml(prefix + item.href) + '">' +
            '<span class="palette-item-top">' +
              '<span class="palette-item-name">' + escapeHtml(item.name) + "</span>" +
              '<span class="palette-item-meta">' + curBadge +
                '<span class="palette-cat">' + escapeHtml(item.cat) + "</span>" +
              "</span>" +
            "</span>" +
            '<span class="palette-item-blurb">' + escapeHtml(item.blurb) + "</span>" +
          "</a>"
        );
      }).join("");

      countEl.textContent = results.length + (results.length === 1 ? " result" : " results");
      input.setAttribute("aria-activedescendant", "rmkr-pal-opt-" + activeIndex);
    }

    function openPalette() {
      closeMenus();
      ensureDom();
      lastFocused = document.activeElement;
      backdrop.hidden = false;
      document.body.classList.add("palette-open");
      activeIndex = 0;
      input.value = "";
      renderList();
      input.focus();
    }

    function closePalette(skipFocus) {
      if (!backdrop || backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.classList.remove("palette-open");
      if (!skipFocus && lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
      lastFocused = null;
    }

    var trigger = document.getElementById("rmkr-palette-open");
    if (trigger) {
      trigger.addEventListener("click", openPalette);
    }

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (backdrop && !backdrop.hidden) closePalette();
        else openPalette();
      } else if (e.key === "Escape") {
        closeMenus();
      }
    });

    if (root.RMKR) {
      root.RMKR.openPalette = openPalette;
      root.RMKR.closePalette = closePalette;
    }
  }

  var api = {
    tools: TOOLS,
    cats: CATS,
    games: GAMES,
    sitePages: SITE_PAGES,
    buildPaletteCatalog: buildPaletteCatalog,
    searchPaletteItems: searchPaletteItems,
    rootPrefix: rootPrefix,
    currentTool: currentTool,
    copy: function (text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text);
      }
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return Promise.resolve();
    },
    download: function (filename, text, type) {
      var blob = new Blob([text], { type: type || "text/plain" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
    },
    setStatus: function (el, msg, kind) {
      if (!el) return;
      el.textContent = msg || "";
      el.className = "status" + (kind ? " " + kind : "");
    },
    bytesToHex: function (buf) {
      return Array.from(new Uint8Array(buf)).map(function (b) {
        return b.toString(16).padStart(2, "0");
      }).join("");
    },
    utf8Bytes: function (str) {
      return new TextEncoder().encode(str);
    }
  };

  if (typeof window !== "undefined") {
    root.RMKR = api;
  }

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  if (typeof document !== "undefined") {
    var onReady = function () {
      injectChrome();
      bumpLocalStat();
      closeMenusOnClick();
      initPalette();
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", onReady);
    } else {
      onReady();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
