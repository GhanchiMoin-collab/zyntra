// START: Phase 2 security
// Ties a "connect an app" trip to the browser that started it. Without this,
// someone could send you THEIR connect link and your Gmail, GitHub etc.
// would be saved into THEIR Zyntra account.
import crypto from "crypto";

const hash = (state) => crypto.createHash("sha256").update(String(state)).digest("hex");
const cookieName = (provider) => `zy_oauth_${String(provider).replace(/[^a-z]/g, "")}`;

// The state sits in the consent address (Trello nests it inside return_url).
function stateFrom(consentUrl) {
  const params = new URL(consentUrl).searchParams;
  if (params.get("state")) return params.get("state");
  const back = params.get("return_url");
  return back ? new URL(back).searchParams.get("state") : null;
}

export function bindState(res, provider, consentUrl) {
  const state = stateFrom(consentUrl);
  if (!state) throw new Error("Could not start the connection.");
  res.setHeader("Set-Cookie", `${cookieName(provider)}=${hash(state)}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
}

export function startedHere(req, provider, state) {
  const wanted = `${cookieName(provider)}=${hash(state)}`;
  return String(req.headers?.cookie || "").split(";").some((c) => c.trim() === wanted);
}
// END: Phase 2 security
