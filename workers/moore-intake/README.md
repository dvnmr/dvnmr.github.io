# Moore Electric intake — Worker + form

Form lives at `/intake` (EN), `/es/intake`, `/vi/intake`. Submissions go to
**228mooreelectric@gmail.com** via MailChannels (free, no API key).

## Deploy (one time)

```bash
cd workers/moore-intake
npx wrangler deploy
# D1 ledger (free tier):
npx wrangler d1 create moore-intake-ledger
# paste the database_id into wrangler.toml, then:
npx wrangler d1 execute moore-intake-ledger --file=schema.sql
npx wrangler deploy
# Optional emergency Slack ping:
npx wrangler secret put SLACK_WEBHOOK_URL
```

Endpoint: `https://moore-electric-intake.dvnmr7.workers.dev`
Health check: `GET /health` → `{ "ok": true }` (sends no mail).

## DNS — REQUIRED before any mail delivers (GoDaddy)

MailChannels returns **401** until the sending domain is authenticated.
Add these two TXT records for `228mooreelectric.com`:

| Type | Host | Value |
|------|------|-------|
| TXT | `@` | `v=spf1 include:relay.mailchannels.net -all` |
| TXT | `_mailchannels` | `v=mc1 cfid=dvnmr7.workers.dev` |

No SPF exists on the domain today, so the SPF record is new (no merge).
Nothing else sends from this domain, so `-all` is safe. After adding,
re-run the test below — expect `{"ok":true}` instead of `mail_declined`.

## Test (after DNS)

```bash
curl -F "name=Test Person" -F "phone=2285550100" \
  -F "town=biloxi" -F "work_type=troubleshooting" \
  -F "urgency=scheduled" -F "best_time=morning" -F "lang=en" \
  https://moore-electric-intake.dvnmr7.workers.dev/submit
```

## The six automations (all in `src/index.js`)

1. **Auto-reply** — "Got it, we'll call you" in Dev's voice (EN/ES/VI), sent
   only when the customer gives an email address (the form's email field is
   optional). Emergency variant: "calling you right now." After-hours
   scheduled variant (before 7 AM / after 7 PM CT): "first thing in the
   morning."
2. **Emergency ping** — `[EMERGENCY]` subject on the email + Slack webhook
   post when `SLACK_WEBHOOK_URL` is set.
3. **Ledger** — every submission in D1 `submissions` (best-effort; a ledger
   failure never blocks the email).
4. **$75 diagnostic up front** — stated on the form itself, same words as
   the site: stated before driving out, credited toward the job.
5. **Photo upload** — image file, max 10 MB, attached to the submission
   email for triage.
6. **After-hours reply** — see (1): scheduled requests outside 7 AM–7 PM
   CT get the morning variant; emergencies always get the right-now variant.

## Copy conflict — "No forms" (Dev decides)

`contact.html` (all three languages) says "No forms, no ticket queues…"
That line is false once this form exists. Proposal, NOT done in this PR:
keep the contact page call-first, change its line to point at the form as
the second option ("Prefer to write it down? Send a request — same-day
answer, no ticket queue."), OR keep "No forms" and link the form only from
the map + town pages. Dev picks before the form goes live.
