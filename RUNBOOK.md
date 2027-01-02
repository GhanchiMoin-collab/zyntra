# Zyntra AI: launch runbook

## Rollback
1. Vercel → Deployments → pick the last good one → ⋯ → Instant Rollback / Promote.
2. Then revert the bad files on GitHub, or the next upload redeploys the problem.
3. Firestore rules roll back separately: Firebase console → Firestore → Rules → history.
4. Code rollback does not undo database changes. Download a backup before risky changes.

## Incident steps
1. Write down the time and what you see. Check Vercel logs and the admin error log.
2. Contain it: roll back, or remove the affected provider key in Vercel and redeploy.
3. Leaked secret: create a new one at the provider, replace it in Vercel, redeploy, delete the old one. Ask before rotating a token-encryption secret: old stored tokens may stop decrypting.
4. If people's data may be exposed, get adult/legal advice on who must be told and how fast.
5. Afterwards, note the cause and add a test.

## Weekly quota and storage check
- [ ] Vercel usage  - [ ] Firebase reads, writes, storage  - [ ] Groq and Tavily usage
- [ ] Moments storage and playback  - [ ] Help page requests

## Live test (mark each on laptop, phone, tablet)
- [ ] Sign up, sign in, sign out (email, Google, Microsoft)
- [ ] Chat, attached file, web search, memory
- [ ] Image generator, Codex preview and publish, data analysis, agent mode
- [ ] Jarvis with a real microphone
- [ ] Projects sharing with a second account; a third account must not see it
- [ ] Scheduled task runs the next day
- [ ] Share chat, Discover, delete share
- [ ] Moments: upload, review, play, delete
- [ ] Connect and disconnect one app
- [ ] Own API key for each provider you offer
- [ ] Razorpay test payment and webhook
- [ ] Backup download and restore on a test account
- [ ] Help request and admin reply
- [ ] Delete a test account

## Load
`node Test/load-check.mjs <preview url>` sends 150 read-only page requests, 10 at a time.
It does not test sign-in, database or AI limits, and does not show that 1,000 users work.
