// START: Phase 2 security
// Stores connected-app tokens encrypted (AES-256-GCM, tied to the owner).
// Old readable tokens keep working and are encrypted the next time they're read.
// Without API_KEY_SECRET nothing changes. In _lib, so not a Vercel function.
import crypto from "crypto";

const FIELDS = ["access_token", "refresh_token"];
const MARK = "enc1:";
const key = () => crypto.createHash("sha256").update("connector:" + process.env.API_KEY_SECRET).digest();

export function protect(uid, data) {
  if (!process.env.API_KEY_SECRET) return data;
  const out = { ...data };
  for (const f of FIELDS) {
    if (typeof out[f] !== "string" || out[f].startsWith(MARK)) continue;
    const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key(), iv);
    c.setAAD(Buffer.from(uid));
    const body = Buffer.concat([c.update(out[f], "utf8"), c.final()]);
    out[f] = MARK + [iv, c.getAuthTag(), body].map((b) => b.toString("base64")).join(".");
  }
  return out;
}

function unlock(uid, value) {
  const [iv, tag, body] = value.slice(MARK.length).split(".").map((s) => Buffer.from(s, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", key(), iv);
  d.setAAD(Buffer.from(uid)); d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}

// Returns the stored record with readable tokens, or null if they can't be
// unlocked (the app then shows "not connected" and the person reconnects).
export async function reveal(uid, snap) {
  const data = { ...snap.data() };
  const plain = {};
  try {
    for (const f of FIELDS) {
      if (typeof data[f] !== "string") continue;
      if (data[f].startsWith(MARK)) data[f] = unlock(uid, data[f]);
      else plain[f] = data[f];
    }
  } catch (error) {
    console.error("could not unlock a connected-app token:", error.message);
    return null;
  }
  if (process.env.API_KEY_SECRET && Object.keys(plain).length && snap.ref) {
    try { await snap.ref.update(protect(uid, plain)); } catch (error) { console.error("token upgrade failed:", error.message); }
  }
  return data;
}
// END: Phase 2 security
