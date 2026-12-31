// ===== ZYNTRA HOMEPAGE: shown at "/" to signed-out first-time visitors, and any time at /#home =====
(function(){
  // the app rewrites "/" to "/chat" while starting, so read the address the visitor actually opened
  const first = new URL(performance.getEntriesByType("navigation")[0]?.name || location.href);
  const forced = first.hash === "#home" || location.hash === "#home";
  let entered = false; try { entered = localStorage.getItem("zyntraEntered") === "1"; } catch {}
  if (first.pathname !== "/" || (!forced && entered)) return;
  const card = ([i, t, d]) => `<article class="zh-card zh-in"><b>${i}</b><h3>${t}</h3><p>${d}</p></article>`;
  const section = (id, kicker, title, body) => `<section id="${id}"><p class="zh-kicker zh-in">${kicker}</p><h2 class="zh-in">${title}</h2>${body}</section>`;
  const text = t => `<p class="zh-lead zh-in">${t}</p>`, grid = a => `<div class="zh-grid">${a.map(card).join("")}</div>`;
  const start = `<button class="zh-btn" data-go="signin">Create your account</button><button class="zh-btn zh-ghost" data-go="app">Explore Zyntra</button>`;
  function show(){
    if (document.getElementById("zyntraHome")) return;
    const el = document.createElement("div"); el.id = "zyntraHome";
    el.innerHTML = `<div class="zh-glow"></div>
<nav><span><img src="/favicon.png" alt=""> Zyntra AI</span><a href="#zh-about">About</a><a href="#zh-eco">Features</a><button class="zh-btn" data-go="app">Open app</button></nav>
<header><p class="zh-kicker">One place to think, make and build</p><h1>Your ideas,<br><em>powered by Zyntra</em></h1><p class="zh-lead">Chat, create images, write code, talk to Jarvis and share what you make.</p><div>${start}</div></header>
${section("zh-about","About","Why Zyntra exists", text("Useful AI tools are often scattered across many apps. Zyntra brings them together in one friendly place, and aims to grow into a connected ecosystem where one idea can move from question to creation to sharing."))}
${section("zh-eco","Ecosystem","Everything in one place", grid([["💬","AI Chat","Ask, learn, write and plan."],["🎨","Image Generator","Turn a description into a picture."],["📁","Projects","Keep related chats and work together."],["🧠","Memory","Zyntra can remember what you choose to keep."],["💻","Codex","Get help writing and fixing code."],["🎙️","Jarvis","Talk to Zyntra with your voice."],["🧩","Plugins","Connect the services you already use."],["🎬","Moments","Share and discover videos."]]))}
${section("zh-jarvis","Voice","Meet Zyntra Jarvis", text("Speak, and Jarvis answers out loud. It can open parts of Zyntra for you and you can interrupt it. A desktop companion is coming soon."))}
${section("zh-moments","Community","Zyntra Moments", grid([["📤","Share","Post your creations."],["🔎","Discover","Find videos from others."],["📺","Channels","Build a home for your work."],["🤝","Interact","Like, comment and connect."]]))}
${section("zh-create","For creators","Built to help you make things", grid([["🔬","Research","Explore a topic step by step."],["✨","Create","Draft text and images."],["🧪","Experiment","Try ideas quickly."],["🛠️","Build","Go from idea to working code."]]))}
${section("zh-vision","Our vision","One connected ecosystem", text("We want Zyntra’s tools to work together, so your projects, voice assistant and community feel like one product."))}
<section class="zh-final zh-in"><h2>Start making something today</h2><div>${start}</div></section>
<footer><a href="/about">About</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms.html">Terms</a><a href="/moments">Moments</a></footer>`;
    el.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#zh-"]');
      if (a) { e.preventDefault(); return el.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" }); }
      const go = e.target.closest("[data-go]"); if (!go) return;
      try { localStorage.setItem("zyntraEntered", "1"); } catch {}
      el.remove(); if (forced) history.replaceState(null, "", "/chat");
      if (go.dataset.go === "signin") document.getElementById("profileSigninBtn")?.click();
    });
    document.body.appendChild(el);
    const seen = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add("zh-on"); seen.unobserve(x.target); } }), { root: el, threshold: .12 });
    el.querySelectorAll(".zh-in").forEach(n => seen.observe(n));
  }
  if (forced) return show();
  // wait for Firebase so signed-in people never see the homepage
  let tries = 0; (function wait(){
    try { const stop = firebase.auth().onAuthStateChanged(u => { setTimeout(() => stop && stop()); if (!u) show(); }); }
    catch { if (++tries < 40) setTimeout(wait, 100); else show(); }
  })();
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
  document.querySelectorAll("#aboutView .page-view-inner, #privacyView .page-view-inner").forEach(page => {
    page.classList.add("zp");
    page.querySelectorAll("h2, h3").forEach(h => { if (h.closest(".about-feature")) return; const a = document.createElement("span"); a.className = "zp-art zi-keep"; a.textContent = pick(h.textContent); a.setAttribute("aria-hidden", "true"); if (getComputedStyle(h.parentElement).display === "flex") { a.classList.add("zp-side"); h.after(a); } else h.before(a); });
    page.querySelectorAll(":scope > *:not(button), .about-feature").forEach(n => { n.classList.add("zp-in"); seen.observe(n); });
  });
})();
