// Gentle, read-only load check of public pages. No sign-in, no AI calls.
// Run: node Test/load-check.mjs https://your-preview-url
const base = process.argv[2]; if (!base) { console.log("Give a URL."); process.exit(1); }
const paths = ["/", "/support.html", "/terms.html"], TOTAL = 150, AT_ONCE = 10;
const times = []; let failed = 0, next = 0;
async function worker() {
  while (next < TOTAL && failed < 10) {
    const url = base.replace(/\/$/, "") + paths[next++ % paths.length], t = Date.now();
    try { const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); await r.arrayBuffer(); if (!r.ok) failed++; } catch { failed++; }
    times.push(Date.now() - t);
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, worker));
times.sort((a, b) => a - b);
console.log({ requests: times.length, failed, medianMs: times[times.length >> 1], p95Ms: times[Math.floor(times.length * 0.95)] });
