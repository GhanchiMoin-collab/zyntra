// ===== ZYNTRA HOMEPAGE: intro screen at "/" until the visitor presses "Continue to AI" (once per visit), or at /#home =====
(function(){
  // the app rewrites "/" to "/chat" while starting, so read the address the visitor actually opened
  const first = new URL(performance.getEntriesByType("navigation")[0]?.name || location.href);
  const forced = first.hash === "#home" || location.hash === "#home";
  let entered = false; try { entered = sessionStorage.getItem("zyntraEntered") === "1"; } catch {}
  // x%, y%, size, colour, symbol, delay
  const TILES = [[6,16,92,"d","",0],[82,12,54,"d","",.2],[88,40,70,"g","",.35],[4,60,74,"v","⌘",.5],[18,74,92,"p","🎨",.65],[72,70,98,"v","🎙️",.8],[86,62,66,"g","🎬",.95],[30,88,64,"d","💻",1.1],[62,86,70,"p","💬",1.2]];
  const tiles = TILES.map(([x,y,s,c,i,d]) => `<i class="zx-tile zx-${c}" style="left:${x}%;top:${y}%;--s:${s}px;--d:${d}s">${i}</i>`).join("");
  const go = `<button class="zh-btn zx-go" data-go="app">Continue to AI →</button><button class="zh-btn zh-ghost" data-go="signin">Create your account</button>`;
  const cube = `<div class="zx-cube"><img src="/favicon.png" alt=""></div>`;
  const cards = a => `<div class="zh-grid">${a.map(([i,t,d]) => `<article class="zh-card zh-in"><b>${i}</b><h3>${t}</h3><p>${d}</p></article>`).join("")}</div>`;
  const road = [["Today","Chat, images, Codex, Jarvis, Projects and Moments."],["Next","A desktop companion you can talk to."],["Then","Tools that work together across your projects."],["Beyond","One connected Zyntra ecosystem."]];
  window.zxArt = { tiles, cube };
  function show(){
    if (document.getElementById("zyntraHome")) return;
    const el = document.createElement("div"); el.id = "zyntraHome";
    el.innerHTML = `<div class="zx-bar"></div><nav><span><img src="/favicon.png" alt=""> Zyntra AI</span><button class="zh-btn" data-go="app">Continue to AI</button></nav>
<header class="zx-hero"><div class="zx-aura"></div>${tiles}<div class="zx-title"><h1>Build with<br>Zyntra AI</h1><p class="zh-lead">Turn an idea into words, pictures and code. Just ask, or just speak.</p><div>${go}</div></div>${cube}</header>
<div class="zx-words"><p>Ask • Create • Code • Speak • Share • Ask • Create • Code</p><p>Imagine • Build • Explore • Learn • Imagine • Build • Explore</p></div>
<section class="zx-stack">${[["01","Ask anything","Chat through questions, plans and homework. Check important answers.","💬"],["02","Make something","Turn words into pictures, drafts and working code.","✨"],["03","Just speak","Jarvis listens, answers out loud and opens parts of Zyntra.","🎙️"],["04","Share it","Post videos on Moments and discover other creators.","🎬"]].map(([n,t,d,i],k) => `<article style="--k:${k}"><small>${n}</small><h2>${t}</h2><p>${d}</p><i>${i}</i></article>`).join("")}</section>
<section class="zx-floor"><div class="zx-gridfloor"></div>${cube}<h2 class="zh-in">One place for your ideas</h2><p class="zh-lead zh-in">Zyntra brings useful AI tools together, so one idea can go from question to creation to sharing.</p></section>
<section><h2 class="zh-in">The Zyntra ecosystem</h2>${cards([["💬","AI Chat","Ask, learn, write and plan."],["🎨","Image Generator","Turn a description into a picture."],["💻","Codex","Write and fix code."],["🎙️","Jarvis","Talk to Zyntra with your voice."],["📁","Projects and Memory","Keep your work and what matters together."],["🧩","Plugins","Connect services you already use."],["🎬","Zyntra Moments","Share videos, discover creators and join in."],["🔬","For creators","Research, experiment and build."]])}</section>
<section class="zx-t zx-zoom"><div><h2>ZYNTRA</h2><p>Keep scrolling. Step inside.</p></div></section>
<section class="zx-t zx-side"><div><h3>Try one of these</h3><ul>${[["📚","Study","“Explain photosynthesis simply, then quiz me.”"],["🎨","Art","“A floating city at sunset, painted.”"],["💻","Code","“Build a snake game in JavaScript.”"],["🧳","Plan","“Plan a 3 day trip on a small budget.”"],["🎙️","Voice","“Open the image generator.”"]].map(([i,t,d]) => `<li><i>${i}</i><b>${t}</b><p>${d}</p></li>`).join("")}</ul></div></section>
<section><h2 class="zh-in">How it works</h2><ol class="zx-steps">${[["Ask","Type it or say it."],["Shape","Change it until it feels right."],["Keep","Save it in a project."],["Share","Show the world on Moments."]].map(([t,d],i) => `<li class="zh-in"><i>${i+1}</i><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></section>
<section><h2 class="zh-in">Roadmap</h2><ol class="zx-road zh-in">${road.map(([a,b],i) => `<li style="--i:${i}"><b>${a}</b><p>${b}</p></li>`).join("")}</ol></section>
<section class="zx-end"><div class="zh-in"><h2>This is just<br>the beginning.</h2><p class="zh-lead">Start making something today.</p><div>${go}</div></div>${cube}</section>
<footer><a href="/about">About</a><button class="zh-link" data-go="contact">Contact</button><a href="/privacy">Privacy</a><a href="/terms.html">Terms</a></footer>`;
    el.addEventListener("scroll", () => { el.style.setProperty("--y", el.scrollTop); el.style.setProperty("--p", el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)); el.querySelectorAll(".zx-t").forEach(n => { const r = n.getBoundingClientRect(); n.style.setProperty("--t", Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - el.clientHeight)))); }); }, { passive: true });
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-go]"); if (!b) return;
      try { sessionStorage.setItem("zyntraEntered", "1"); } catch {}
      el.classList.add("zx-leave");
      setTimeout(() => { el.remove(); if (forced) history.replaceState(null, "", "/chat"); if (b.dataset.go === "signin") document.getElementById("profileSigninBtn")?.click(); if (b.dataset.go === "contact") document.getElementById("contactBtn")?.click(); }, 450);
    });
    document.body.appendChild(el);
    const seen = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add("zh-on"); seen.unobserve(x.target); } }), { root: el, threshold: .12 });
    el.querySelectorAll(".zh-in").forEach(n => seen.observe(n));
  }
  if (forced || (first.pathname === "/" && !entered)) show();
})();
// ===== ZYNTRA API SYSTEM (Settings) =====
(function(){
  const real = window.fetch.bind(window);
  const user = () => { try { return firebase.auth().currentUser; } catch { return null; } };
  window.fetch = async (url, opts = {}) => {
    if (typeof url === "string" && /^\/api\/(chat|speak|transcribe)\b/.test(url) && user()) {
      const headers = new Headers(opts.headers || {}); headers.set("x-zyntra-token", await user().getIdToken()); opts = { ...opts, headers };
    }
    return real(url, opts);
  };
  const $ = id => document.getElementById(id);
  // START: Phase 3 multi-provider
  let savedKeys = {};
  const provider = () => $("akProvider").value;
  function fillModels(list, chosen){
    $("akModel").replaceChildren(...list.map(m => new Option(m, m)));
    if (chosen && list.includes(chosen)) $("akModel").value = chosen;
    $("akModelRow").style.display = list.length && provider() !== "groq" ? "" : "none";
  }
  // END: Phase 3 multi-provider
  async function call(body){
    if (!user()) return show({ error: "Sign in to use your own key." });
    $("akStatus").textContent = "Checking…";
    try {
      const r = await real("/api/auth/oauth-manage", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user().getIdToken() }, body: JSON.stringify({ groqKey: body }) });
      const data = await r.json(); show(data); return data;
    } catch { show({ error: "Network problem. Try again." }); }
  }
  function show(d){
    $("akStatus").textContent = d.error || (d.enabled ? `Using My API (key ending ${d.last4})` : d.saved ? `Using Zyntra API. Your key ending ${d.last4} is saved but off.` : "Using Zyntra API");
    if (!d.error) {
      $("akMine").checked = d.enabled; $("akMine").disabled = !d.saved;
      // START: Phase 3 multi-provider
      savedKeys = d.providers || {};
      $("akProvider").value = d.provider || "groq";
      const model = savedKeys[provider()]?.model;
      if (d.models) fillModels(d.models, model); else if (model) fillModels([model], model); else fillModels([]);
      // END: Phase 3 multi-provider
    }
    if (d.error && d.models) fillModels(d.models); // Phase 3: let them pick another model and save again
    // START: Phase 3 usage tracking
    let line = $("akUsage");
    if (!line) { line = document.createElement("p"); line.id = "akUsage"; $("akStatus").after(line); }
    const u = d.usage;
    const parts = u ? Object.entries(u.byFeature).map(([name, n]) => `${({ chat: "Chat", speak: "Voice replies", transcribe: "Speech to text" })[name] || "Other"} ${n}`) : [];
    line.textContent = d.saved && u ? `Your key, last 30 days: ${u.ok} successful, ${u.fail} failed${parts.length ? ` (${parts.join(", ")})` : ""}.` : "";
    // END: Phase 3 usage tracking
  }
  // START: Phase 3 multi-provider
  // The key box is emptied only after a successful save, so another model can be tried.
  $("akSave").onclick = async () => { const d = await call({ op: "save", provider: provider(), model: $("akModel").value || undefined, key: $("akKey").value, adult: $("akAdult").checked }); if (d && !d.error) $("akKey").value = ""; };
  $("akMine").onchange = () => call({ op: "mode", provider: provider(), enabled: $("akMine").checked });
  $("akRemove").onclick = () => call({ op: "remove", provider: provider() });
  $("akProvider").onchange = async () => {
    fillModels([]); $("akKey").value = "";
    if (!savedKeys[provider()]) { $("akStatus").textContent = "No key saved for this company yet. Paste one and press Save."; return; }
    await call({ op: "select", provider: provider() });
    if (provider() !== "groq") call({ op: "models", provider: provider() });
  };
  $("akModel").onchange = () => { if (savedKeys[provider()] && !$("akKey").value) call({ op: "model", provider: provider(), model: $("akModel").value }); };
  document.querySelector('[data-settings-section="api"]').addEventListener("click", async () => { const d = await call({ op: "status" }); if (d?.saved && d.provider !== "groq") call({ op: "models", provider: d.provider }); });
  // END: Phase 3 multi-provider
})();
// ===== About and Privacy: reveal on scroll, with a picture beside each section =====
(function(){
  const pick = t => /data|collect/i.test(t) ? "🗂️" : /secur|protect/i.test(t) ? "🔒" : /cookie/i.test(t) ? "🍪" : /contact|question/i.test(t) ? "✉️" : /delet|right|choice/i.test(t) ? "🧹" : /child|age/i.test(t) ? "🛡️" : /ai|groq|third/i.test(t) ? "🤖" : "✨";
  const seen = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add("zp-on"); seen.unobserve(x.target); } }));
  document.querySelectorAll("#aboutView .page-view-inner, #privacyView .page-view-inner, #contactView .page-view-inner").forEach(page => {
    page.classList.add("zp");
    page.querySelectorAll("h2, h3").forEach(h => { if (h.closest(".about-feature")) return; const a = document.createElement("span"); a.className = "zp-art zi-keep"; a.textContent = pick(h.textContent); a.setAttribute("aria-hidden", "true"); if (getComputedStyle(h.parentElement).display === "flex") { a.classList.add("zp-side"); h.after(a); } else h.before(a); });
    page.querySelectorAll(":scope > *:not(button), .about-feature").forEach(n => { n.classList.add("zp-in"); seen.observe(n); });
  });
})();
// ===== About, Privacy and Contact: same cinematic style as the intro =====
(function(){
  const pages = { aboutView: ["One AI.<br>Infinite possibilities.", "Who we are and where Zyntra is going."], privacyView: ["Your privacy,<br>in plain sight.", "What Zyntra collects, why, and your choices."], contactView: ["Say hello.", "Questions, ideas or problems: we want to hear them."] };
  Object.assign(pages, { projectsView: ["Your projects.", "Keep chats and work together."], pluginsView: ["Connect<br>your apps.", "Let Zyntra help inside the services you use."], scheduledView: ["Set it.<br>Forget it.", "Zyntra runs your tasks for you."], discoverView: ["Discover.", "Apps and games made with Zyntra."] });
  Object.entries(pages).forEach(([id, [title, line]]) => {
    const view = document.getElementById(id), page = view?.querySelector(".page-view-inner") || view; if (!page || !window.zxArt) return;
    view.classList.add("zx-page"); if (!/about|privacy/.test(id)) view.classList.add("zx-tool");
    const hero = document.createElement("header"); hero.className = "zx-pagehero zi-keep";
    hero.innerHTML = `<div class="zx-aura"></div>${window.zxArt.tiles}<div class="zx-title"><h1>${title}</h1><p>${line}</p></div>${window.zxArt.cube}<span class="zx-down">Scroll ↓</span>`;
    const back = page.querySelector(".page-view-back-btn"); back ? back.after(hero) : page.prepend(hero);
    const end = document.createElement("div"); end.className = "zx-pageend zi-keep"; end.innerHTML = `${window.zxArt.cube}<h2>This is just<br>the beginning.</h2>`; if (!view.classList.contains("zx-tool")) page.append(end);
    const bar = document.createElement("div"); bar.className = "zx-bar"; view.prepend(bar);
    view.addEventListener("scroll", () => { view.style.setProperty("--y", view.scrollTop); view.style.setProperty("--p", view.scrollTop / Math.max(1, view.scrollHeight - view.clientHeight)); }, { passive: true });
  });
})();
// ===== Upgrade plan and Contact popups: full-screen scrolling versions. Buttons and payments are unchanged. =====
(function(){
  [["pricingModal", "#pricingPlansView", "Do more<br>with Zyntra.", "Compare the plans and pick what fits."], ["imageModal", ".modal-box", "Imagine it.<br>See it.", "Describe a picture and Zyntra creates it."], ["posterModal", ".modal-box", "Design<br>a poster.", "Turn an idea into something people notice."], ["contactModal", ".modal-box", "Say hello.", "Questions, ideas or problems: we want to hear them."]].forEach(([id, where, title, line]) => {
    const modal = document.getElementById(id), box = modal?.querySelector(".modal-box"), page = where === ".modal-box" ? box : modal?.querySelector(where);
    if (!page || !window.zxArt) return;
    modal.classList.add("zx-full"); if (/image|poster/.test(id)) modal.classList.add("zx-tool");
    const hero = document.createElement("header"); hero.className = "zx-pagehero zi-keep";
    hero.innerHTML = `<div class="zx-aura"></div>${window.zxArt.tiles}<div class="zx-title"><h1>${title}</h1><p>${line}</p></div>${window.zxArt.cube}<span class="zx-down">Scroll ↓</span>`;
    const close = page.querySelector(":scope > .modal-close"); close ? close.after(hero) : page.prepend(hero);
    const bar = document.createElement("div"); bar.className = "zx-bar"; box.prepend(bar);
    box.addEventListener("scroll", () => { box.style.setProperty("--y", box.scrollTop); box.style.setProperty("--p", box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight)); }, { passive: true });
    const seen = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add("zp-on"); seen.unobserve(x.target); } }), { root: box });
    modal.querySelectorAll(".pricing-card, .modal-input-row").forEach(n => { n.classList.add("zp-in"); seen.observe(n); });
  });
})();
// ===== Soft light on cards =====
(function(){
  // soft light that follows the pointer across cards
  document.addEventListener("pointermove", e => { const c = e.target.closest?.(".zh-card,.zx-stack article,.about-feature,.pricing-card,.project-card"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); }, { passive: true });
})();
// ===== Codex, Agent Mode, Data Analysis, Business Tools: a scrolling intro, once per visit each =====
(function(){
  const MODES = {
    codex: ["Code it.", "Write, explain and fix code.", [["Build a game", "Build a snake game in JavaScript"], ["Fix a bug", "Find and fix the bug in this code: "], ["Explain", "Explain this code simply: "]]],
    agent: ["Give it<br>a mission.", "Agent Mode works through a task step by step.", [["Research", "Research this topic and summarise what matters: "], ["Plan", "Make a step by step plan to "], ["Compare", "Compare these options and recommend one: "]]],
    data: ["See your<br>numbers.", "Upload a file and ask questions about it.", [["Summarise", "Summarise the most important things in this data"], ["Chart", "Make a chart showing the main trend"], ["Check", "Find missing or unusual values"]]],
    business: ["Grow<br>an idea.", "Ideas, names and plans to start from.", [["Ideas", "Give me business ideas for "], ["Names", "Suggest names for "], ["Plan", "Write a one page plan for "]]]
  };
  const seen = new Set();
  document.addEventListener("click", e => {
    const key = e.target.closest?.(".nav-item[data-tool], .sidebar-nav [data-tool]")?.dataset.tool, m = MODES[key];
    if (!m || seen.has(key) || !window.zxArt) return;
    seen.add(key);
    const el = document.createElement("div"); el.id = "zMode"; el.className = "zi-keep";
    el.innerHTML = `<div class="zx-bar"></div><button type="button" class="zm-close" aria-label="Close">✕</button><header class="zx-pagehero"><div class="zx-aura"></div>${window.zxArt.tiles}<div class="zx-title"><h1>${m[0]}</h1><p>${m[1]}</p></div>${window.zxArt.cube}<span class="zx-down">Scroll ↓</span></header><section><h2>Start with one</h2>${m[2].map(([t, p], i) => `<button type="button" class="zm-card" data-i="${i}"><b>${t}</b><span>${p}…</span></button>`).join("")}<button type="button" class="zm-go">Start typing</button></section>`;
    el.addEventListener("scroll", () => el.style.setProperty("--p", el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)), { passive: true });
    el.addEventListener("click", ev => {
      const card = ev.target.closest(".zm-card"); if (!card && !ev.target.closest(".zm-go, .zm-close")) return;
      el.remove(); const box = document.getElementById("userInput");
      if (box) { if (card) box.value = m[2][card.dataset.i][1]; box.focus(); }
    });
    document.body.append(el);
  });
})();

// START: Phase 4 backups (Admin page)
(function(){
  const page = document.querySelector("#adminView #adminBody");
  if (!page) return;
  const box = document.createElement("div");
  box.className = "ak-box";
  box.innerHTML = '<h3>Database backup</h3><p>The file is encrypted with your password before it is saved. If you lose the password, the backup cannot be opened.</p><input type="password" id="bkPass" placeholder="Backup password (12 characters or more)" autocomplete="new-password"><button type="button" id="bkMake">Download backup</button><label>Restore missing records from a backup <input type="file" id="bkFile" accept=".zyb"></label><p id="bkStatus" role="status"></p>';
  page.after(box);
  const $ = (id) => document.getElementById(id), say = (t) => { $("bkStatus").textContent = t; };
  const post = async (action, body) => {
    const token = await firebase.auth().currentUser.getIdToken();
    const r = await fetch("/api/payment?action=" + action, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Request failed.");
    return d;
  };
  const keyFrom = async (pass, salt) => crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 310000 }, await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  $("bkMake").onclick = async () => {
    const pass = $("bkPass").value;
    if (pass.length < 12) return say("Use a password of at least 12 characters.");
    $("bkMake").disabled = true;
    try {
      const docs = [], queue = [...(await post("backup", {})).collections];
      while (queue.length) {
        const collection = queue.shift();
        let after = null;
        do {
          const part = await post("backup", { collection, after });
          docs.push(...part.docs); queue.push(...part.collections); after = part.next;
          say(`Reading… ${docs.length} records`);
        } while (after);
      }
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(pass, salt), new TextEncoder().encode(JSON.stringify({ made: new Date().toISOString(), docs })));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([salt, iv, sealed]));
      a.download = `zyntra-backup-${new Date().toISOString().slice(0, 10)}.zyb`;
      a.click(); URL.revokeObjectURL(a.href);
      say(`Saved ${docs.length} records.`);
    } catch (e) { say("Backup failed, no file saved: " + e.message); }
    $("bkMake").disabled = false;
  };
  $("bkFile").onchange = async () => {
    const file = $("bkFile").files[0];
    $("bkFile").value = "";
    if (!file) return;
    let backup;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, await keyFrom($("bkPass").value, bytes.slice(0, 16)), bytes.slice(28));
      backup = JSON.parse(new TextDecoder().decode(plain));
    } catch { return say("Wrong password or damaged file."); }
    if (!confirm(`Restore missing records from ${backup.made.slice(0, 10)}? Data deleted since then, including deleted accounts, will come back.`)) return;
    try {
      let added = 0, kept = 0, batch = [], size = 0;
      const send = async () => { if (!batch.length) return; const r = await post("restore", { docs: batch }); added += r.added; kept += r.kept; batch = []; size = 0; say(`Restoring… ${added} added`); };
      for (const doc of backup.docs) {
        const length = JSON.stringify(doc).length;
        if (batch.length >= 100 || size + length > 2500000) await send();
        batch.push(doc); size += length;
      }
      await send();
      say(`Done. ${added} added, ${kept} already there and left unchanged.`);
    } catch (e) { say("Restore stopped: " + e.message); }
  };
})();
// END: Phase 4 backups

// START: Phase 4 error logging
(function(){
  const real = window.fetch.bind(window);
  let sent = 0;
  const report = (message, where) => {
    if (!message || sent >= 5) return;
    sent++;
    real("/api/payment?action=log-error", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: String(message).slice(0, 300), where: where || "", page: location.pathname }) }).catch(() => {});
  };
  addEventListener("error", (e) => { if (e.filename && e.filename.startsWith(location.origin)) report(e.message, `${e.filename.slice(location.origin.length)}:${e.lineno}`); });
  addEventListener("unhandledrejection", (e) => { if (e.reason?.name !== "AbortError") report(e.reason?.message || e.reason, "promise"); });
  // server failures the person actually saw
  const next = window.fetch;
  window.fetch = async (url, opts) => {
    const res = await next(url, opts);
    if (typeof url === "string" && url.startsWith("/api/") && res.status >= 500 && !url.includes("log-error")) report(`Server error ${res.status}`, url.split("?")[0]);
    return res;
  };
  // the list on the Admin page
  const page = document.querySelector("#adminView #adminBody");
  if (!page) return;
  const box = document.createElement("div");
  box.className = "ak-box";
  box.innerHTML = '<h3>Errors, last 14 days</h3><button type="button" id="elLoad">Show errors</button><div id="elList"></div>';
  page.after(box);
  document.getElementById("elLoad").onclick = async () => {
    const list = document.getElementById("elList");
    list.textContent = "Loading…";
    try {
      const token = await firebase.auth().currentUser.getIdToken();
      const r = await real("/api/payment?action=errors", { method: "POST", headers: { Authorization: "Bearer " + token } });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      // textContent only: these messages come from other people's browsers
      list.replaceChildren(...d.errors.map((x) => { const p = document.createElement("p"); p.textContent = `${x.day} · ${x.count}× · ${x.message} (${x.where || x.page})`; return p; }));
      if (!d.errors.length) list.textContent = "No errors recorded.";
    } catch (e) { list.textContent = "Could not load: " + e.message; }
  };
})();
// END: Phase 4 error logging

// START: Phase 5 accessibility names
// Gives screen readers a name for controls that only show a switch or an emoji.
(function(){
  const label = (el, text) => { if (el && text && !el.hasAttribute("aria-label")) el.setAttribute("aria-label", text.trim().replace(/\s+/g, " ").slice(0, 80)); };
  label(document.getElementById("settingsAutoScrollToggle"), "Auto-scroll");
  label(document.getElementById("settingsSoundToggle"), "Sound");
  label(document.getElementById("settingsDesktopNotifToggle"), "Desktop notifications");
  document.querySelectorAll("button").forEach((b) => {
    const words = /[\p{L}\p{N}]/u.test(b.textContent);
    if (!words && b.title) label(b, b.title);
  });
  label(document.getElementById("personaPillBtn"), "Choose a persona");
  label(document.getElementById("hamburgerBtn"), "Open menu");
  label(document.getElementById("sidebarCloseBtn"), "Close menu");
  label(document.getElementById("gateGoogleBtn"), "Continue with Google");
  label(document.getElementById("gateMicrosoftBtn"), "Continue with Microsoft");
  document.querySelectorAll('button[id$="Close"]').forEach((b) => label(b, "Close"));
  label(document.getElementById("notifBellBtn"), "Notifications");
  document.getElementById("akStatus")?.setAttribute("aria-live", "polite");
  document.getElementById("bkStatus")?.setAttribute("aria-live", "polite");
})();
// END: Phase 5 accessibility names
