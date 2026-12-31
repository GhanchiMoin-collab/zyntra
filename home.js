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
  async function call(body){
    if (!user()) return show({ error: "Sign in to use your own key." });
    $("akStatus").textContent = "Checking…";
    try {
      const r = await real("/api/auth/oauth-manage", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + await user().getIdToken() }, body: JSON.stringify({ groqKey: body }) });
      show(await r.json());
    } catch { show({ error: "Network problem. Try again." }); }
  }
  function show(d){
    $("akStatus").textContent = d.error || (d.enabled ? `Using My API (key ending ${d.last4})` : d.saved ? `Using Zyntra API. Your key ending ${d.last4} is saved but off.` : "Using Zyntra API");
    if (!d.error) { $("akMine").checked = d.enabled; $("akMine").disabled = !d.saved; }
  }
  $("akSave").onclick = () => { const key = $("akKey").value; $("akKey").value = ""; call({ op: "save", key, adult: $("akAdult").checked }); };
  $("akMine").onchange = () => call({ op: "mode", enabled: $("akMine").checked });
  $("akRemove").onclick = () => call({ op: "remove" });
  document.querySelector('[data-settings-section="api"]').addEventListener("click", () => call({ op: "status" }));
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
  Object.entries(pages).forEach(([id, [title, line]]) => {
    const view = document.getElementById(id), page = view?.querySelector(".page-view-inner"); if (!page || !window.zxArt) return;
    view.classList.add("zx-page");
    const hero = document.createElement("header"); hero.className = "zx-pagehero zi-keep";
    hero.innerHTML = `<div class="zx-aura"></div>${window.zxArt.tiles}<div class="zx-title"><h1>${title}</h1><p>${line}</p></div>${window.zxArt.cube}<span class="zx-down">Scroll ↓</span>`;
    const back = page.querySelector(".page-view-back-btn"); back ? back.after(hero) : page.prepend(hero);
    const end = document.createElement("div"); end.className = "zx-pageend zi-keep"; end.innerHTML = `${window.zxArt.cube}<h2>This is just<br>the beginning.</h2>`; page.append(end);
    const bar = document.createElement("div"); bar.className = "zx-bar"; view.prepend(bar);
    view.addEventListener("scroll", () => { view.style.setProperty("--y", view.scrollTop); view.style.setProperty("--p", view.scrollTop / Math.max(1, view.scrollHeight - view.clientHeight)); }, { passive: true });
  });
})();
// ===== Upgrade plan and Contact popups: full-screen scrolling versions. Buttons and payments are unchanged. =====
(function(){
  [["pricingModal", "#pricingPlansView", "Do more<br>with Zyntra.", "Compare the plans and pick what fits."], ["contactModal", ".modal-box", "Say hello.", "Questions, ideas or problems: we want to hear them."]].forEach(([id, where, title, line]) => {
    const modal = document.getElementById(id), box = modal?.querySelector(".modal-box"), page = where === ".modal-box" ? box : modal?.querySelector(where);
    if (!page || !window.zxArt) return;
    modal.classList.add("zx-full");
    const hero = document.createElement("header"); hero.className = "zx-pagehero zi-keep";
    hero.innerHTML = `<div class="zx-aura"></div>${window.zxArt.tiles}<div class="zx-title"><h1>${title}</h1><p>${line}</p></div>${window.zxArt.cube}<span class="zx-down">Scroll ↓</span>`;
    const close = page.querySelector(":scope > .modal-close"); close ? close.after(hero) : page.prepend(hero);
    const bar = document.createElement("div"); bar.className = "zx-bar"; box.prepend(bar);
    box.addEventListener("scroll", () => { box.style.setProperty("--y", box.scrollTop); box.style.setProperty("--p", box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight)); }, { passive: true });
    const seen = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add("zp-on"); seen.unobserve(x.target); } }), { root: box });
    modal.querySelectorAll(".pricing-card, .modal-input-row").forEach(n => { n.classList.add("zp-in"); seen.observe(n); });
  });
})();
// ===== ZYNTRA ORB: jump anywhere or start an idea (button, or Ctrl/Cmd + K) =====
(function(){
  const $ = id => document.getElementById(id);
  const nav = name => [...document.querySelectorAll(".sidebar-nav > *")].find(n => n.textContent.includes(name))?.click();
  const ask = text => { $("navChat")?.click(); const box = $("userInput"); if (!box) return; box.value = text; if (text.trim().endsWith(":")) box.focus(); else $("sendMessage")?.click(); };
  const PLACES = [["💬","AI Chat",() => $("navChat")?.click()],["🎨","Image Generator",() => nav("Image Generator")],["💻","Codex",() => nav("Codex")],["🎙️","Zyntra Jarvis",() => nav("Zyntra Jarvis")],["📁","Projects",() => $("navProjects")?.click()],["⏰","Scheduled",() => $("navScheduled")?.click()],["🎬","Moments",() => $("navMoments")?.click()],["✨","New chat",() => $("newChatBtn")?.click()]];
  // extra tools
  const toast = text => { let t = $("zToast"); if (!t) { t = document.createElement("div"); t.id = "zToast"; t.setAttribute("role", "status"); document.body.append(t); } t.textContent = text; t.hidden = false; clearTimeout(t.timer); t.timer = setTimeout(() => t.hidden = true, 3500); };
  const lastReply = () => [...document.querySelectorAll(".ai-message-content")].pop()?.innerText.trim();
  let timer;
  PLACES.push(
    ["📋","Copy last answer", async () => { const t = lastReply(); if (!t) return toast("No answer yet"); try { await navigator.clipboard.writeText(t); toast("Copied"); } catch { toast("Could not copy"); } }],
    ["🔊","Read last answer (or stop)", () => { if (speechSynthesis.speaking) return speechSynthesis.cancel(); const t = lastReply(); if (!t) return toast("No answer yet"); speechSynthesis.speak(new SpeechSynthesisUtterance(t.slice(0, 1500))); }],
    ["💾","Save this chat as a file", () => { const all = [...document.querySelectorAll(".user-message, .ai-message-content")]; if (!all.length) return toast("Nothing to save yet"); const text = all.map(n => (n.classList.contains("user-message") ? "You: " : "Zyntra: ") + n.innerText.trim()).join("\n\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = "zyntra-chat.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }],
    ["⏳","Focus timer: 25 minutes (or stop)", () => { if (timer) { clearInterval(timer); timer = null; orb.removeAttribute("data-time"); return toast("Timer stopped"); } const end = Date.now() + 25 * 60000; const tick = () => { const left = Math.ceil((end - Date.now()) / 1000); if (left <= 0) { clearInterval(timer); timer = null; orb.removeAttribute("data-time"); return toast("Time is up. Take a short break!"); } orb.dataset.time = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }; timer = setInterval(tick, 1000); tick(); toast("Focus time started"); }]
  );
  const IDEAS = [["💡","Surprise me","Give me one surprising, useful project idea I could finish this weekend, with the first three steps."],["🎓","Teach me","Teach me this simply, then quiz me with 3 questions: "],["🚀","Plan it","Turn this idea into a short step by step plan: "]];
  const orb = document.createElement("button"); orb.id = "zOrb"; orb.type = "button"; orb.title = "Zyntra Orb (Ctrl+K)"; orb.setAttribute("aria-label", "Open Zyntra Orb");
  const sheet = document.createElement("div"); sheet.id = "zSheet"; sheet.hidden = true; sheet.className = "zi-keep";
  sheet.innerHTML = `<div role="dialog" aria-label="Zyntra Orb"><input id="zq" placeholder="Type an idea or a place…" autocomplete="off"><div id="zl"></div></div>`;
  document.body.append(orb, sheet);
  const q = sheet.querySelector("#zq"), list = sheet.querySelector("#zl");
  let items = [];
  function draw(){
    const t = q.value.trim().toLowerCase();
    items = [...PLACES.filter(p => p[1].toLowerCase().includes(t)), ...(t ? [["➤", "Ask Zyntra: " + q.value.trim(), () => ask(q.value.trim())]] : IDEAS.map(([i,n,p]) => [i, n, () => ask(p)]))];
    list.replaceChildren(...items.map(([i,n,run], k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = i + "  " + n; b.style.setProperty("--i", k); b.onclick = () => { close(); run(); }; return b; }));
  }
  const open = () => { sheet.hidden = false; q.value = ""; draw(); q.focus(); };
  const close = () => { sheet.hidden = true; };
  orb.onclick = open; q.oninput = draw;
  sheet.onclick = e => { if (e.target === sheet) close(); };
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); sheet.hidden ? open() : close(); }
    else if (e.key === "Escape") close();
    else if (e.key === "Enter" && !sheet.hidden && e.target === q) { e.preventDefault(); const first = items[0]; close(); first?.[2](); }
  });
  // soft light that follows the pointer across cards
  document.addEventListener("pointermove", e => { const c = e.target.closest?.(".zh-card,.zx-stack article,.about-feature,.pricing-card,.project-card"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px"); }, { passive: true });
})();
