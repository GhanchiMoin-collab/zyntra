import { groqKey, withUserKey } from "./_lib/groqKey.js";
// Transcribes a short recorded audio clip using Groq's Whisper — used by
// the Jarvis live voice call to turn each utterance into text. Replaces
// the old browser-native SpeechRecognition, which only ever worked
// reliably in Chrome; Whisper works the same everywhere and is generally
// more accurate, especially with accents/background noise.
//
// Body parsing is disabled because the client sends the raw recorded
// audio bytes directly (not JSON) — simplest way to get a Blob from
// MediaRecorder to Groq without extra multipart handling on the client.

import { createLimiter, clientKey } from "./_lib/rateLimit.js";
import { underDailyCap } from "./_lib/dailyCap.js";

export const config = { api: { bodyParser: false } };

// One spoken sentence is a few hundred KB of compressed audio; 4 MB is already very generous.
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
// Voice sends one clip per sentence; this is far above real use but stops scripted abuse of our Groq quota.
const limiter = createLimiter({ max: 45, windowMs: 60 * 1000 });

async function readRawBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_AUDIO_BYTES) throw new Error("Audio too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const gate = limiter.hit(clientKey(req));
  if (!gate.ok) { res.setHeader('Retry-After', String(gate.retryAfterSec)); return res.status(429).json({ error: 'Too many voice requests. Please wait a moment.' }); }
  // START: Phase 1 security
  if (!(await underDailyCap("stt", clientKey(req), 600))) return res.status(429).json({ error: "Daily voice limit reached. Try again tomorrow." });
  // END: Phase 1 security
  const ct = String(req.headers['content-type'] || '');
  if (ct && !/^(audio\/|video\/webm|application\/octet-stream)/i.test(ct)) return res.status(415).json({ error: 'Unsupported audio type.' });

  try {
    const buf = await readRawBody(req);
    if (!buf.length) return res.status(400).json({ error: 'No audio received.' });

    const contentType = req.headers['content-type'] || 'audio/webm';
    const blob = new Blob([buf], { type: contentType });
    const form = new FormData();
    form.append('file', blob, 'audio.webm');
    form.append('model', 'whisper-large-v3-turbo');
    // START: Jarvis language lock
    const lang = String(req.query?.lang || '');
    if (['en', 'hi', 'gu'].includes(lang)) form.append('language', lang);
    // END: Jarvis language lock
    // verbose_json adds the language Whisper detected in the audio, which
    // the client uses to reply (and speak) in that same language.
    form.append('response_format', 'verbose_json');

    const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${groqKey()}` },
      body: form
    });

    const data = await groqRes.json().catch(() => null);
    if (!groqRes.ok) {
      console.error('transcribe error:', data);
      return res.status(502).json({ error: data?.error?.message || 'Transcription failed.' });
    }

    return res.status(200).json({ text: (data?.text || '').trim(), language: (data?.language || '').toString().toLowerCase() });
  } catch (error) {
    console.error('transcribe error:', error);
    if (String(error && error.message) === 'Audio too large') return res.status(413).json({ error: 'That recording is too long. Try a shorter sentence.' });
    return res.status(500).json({ error: 'Could not transcribe that.' });
  }
}

export default withUserKey(handler);
