const KEYS = ["enter","tab","escape","backspace","up","down","left","right","ctrl+a","ctrl+c","ctrl+v","ctrl+s","ctrl+t","ctrl+l"];
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
function validate(s) {
  if (!s || typeof s !== "object") return null;
  const say = String(s.say || "").slice(0, 300), a = s.action;
  if (a === "done") return { action: a, say };
  if (["click","double_click","right_click"].includes(a)) return num(s.x,0,1000) && num(s.y,0,1000) ? { action: a, x: s.x, y: s.y, say } : null;
  if (a === "type") return typeof s.text === "string" && s.text && s.text.length <= 300 && !/[\r\n\t]/.test(s.text) ? { action: a, text: s.text, say } : null;
  if (a === "key") return KEYS.includes(s.key) ? { action: a, key: s.key, say } : null;
  if (a === "scroll") return num(s.amount,-5,5) ? { action: a, amount: Math.round(s.amount), say } : null;
  return null;
}
// d: look(needImage), notes(), ask(body), approve(step) -> "allow" | "all" | "stop", perform(step), point(step), stopped(), say(text)
async function runTask(task, guide, d) {
  const history = []; let auto = false, needImage = false;
  for (let i = 0; i < 15; i++) {
    if (d.stopped()) return d.say("Stopped");
    for (const fix of d.notes ? d.notes() : []) history.push({ userCorrection: fix });
    const seen = await d.look(needImage); needImage = false;
    const raw = await d.ask({ ...seen, task, history, guide });
    if (raw && raw.action === "look" && !seen.image) { needImage = true; continue; }
    let step = raw;
    if (raw && Number.isInteger(raw.id) && seen.elements) {
      const el = seen.elements.find((e) => e.id === raw.id);
      step = el && { ...raw, x: el.x, y: el.y };
    }
    step = validate(step);
    if (d.stopped()) return d.say("Stopped");
    if (!step) return d.say("The AI suggested something not allowed, so I stopped.");
    if (step.action === "done") return d.say(step.say || "Done");
    if (guide) { if ("x" in step) await d.point(step); return d.say(step.say); }
    // typing and key presses always ask, even after "allow clicks"
    if (!auto || step.action === "type" || step.action === "key") {
      const answer = await d.approve(step);
      if (answer === "stop") return d.say("Stopped");
      if (answer === "all") auto = true;
    }
    if (d.stopped()) return d.say("Stopped");
    d.say(step.say); await d.perform(step); history.push(step);
  }
  d.say("Stopped after 15 steps.");
}
module.exports = { validate, runTask };
