// Security rules for the companion. No Electron here, so it can be tested on its own.
const crypto = require("crypto");
const ORIGIN = "https://zyntra-ai-psi.vercel.app";
const APPS = { notepad: "notepad.exe", calculator: "calc.exe", paint: "mspaint.exe", explorer: "explorer.exe" };
const newCode = () => String(crypto.randomInt(100000, 1000000));

function plan(action, value) {
  value = String(value || "").slice(0, 500);
  if (action === "open_app") { const k = value.toLowerCase(); return Object.hasOwn(APPS, k) ? { kind: "app", target: APPS[k] } : null; }
  if (action === "search") return value ? { kind: "url", target: "https://www.google.com/search?q=" + encodeURIComponent(value) } : null;
  if (action === "open_url") { try { const u = new URL(value); return u.protocol === "https:" ? { kind: "url", target: u.href } : null; } catch { return null; } }
  return null;
}

// deps: confirm(text), execute(plan), log(text), showCode(code), tokens (Set), enabled()
function createHandler(deps) {
  let code = newCode(), wrong = 0, busy = false;
  const handle = async (origin, msg) => {
    if (origin !== ORIGIN) return { ok: false, error: "Origin not allowed" };
    if (!deps.enabled()) return { ok: false, error: "Desktop control is switched off" };
    if (msg && msg.type === "pair") {
      if (msg.code !== code) { if (++wrong >= 5) { code = newCode(); wrong = 0; deps.showCode(code); } return { ok: false, error: "Wrong code" }; }
      const token = crypto.randomBytes(24).toString("hex");
      deps.tokens.add(token); code = newCode(); wrong = 0;
      return { ok: true, token };
    }
    if (!msg || msg.type !== "run" || !deps.tokens.has(msg.token)) return { ok: false, error: "Not paired" };
    const p = plan(msg.action, msg.value);
    if (!p) return { ok: false, error: "That action is not allowed" };
    if (busy) return { ok: false, error: "Answer the open confirmation first" };
    busy = true;
    try {
      const yes = await deps.confirm("Zyntra wants to open:\n" + p.target);
      deps.log((yes ? "ALLOWED " : "DENIED ") + p.target);
      if (!yes || !deps.enabled()) return { ok: false, error: "Cancelled" };
      await deps.execute(p);
      return { ok: true };
    } catch { return { ok: false, error: "Action failed" }; }
    finally { busy = false; }
  };
  handle.code = () => code;
  return handle;
}
module.exports = { createHandler, plan, ORIGIN };
