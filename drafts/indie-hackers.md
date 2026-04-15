# Indie Hackers Post

**Title:** I documented 31 ways AI agents break e-commerce, then built the fix

---

**Body:**

Last year I watched an AI agent double-refund a Shopify order. $400. No recovery path.

The agent hit a rate limit while processing a refund. Retried — standard retry logic. Shopify processed both. The first refund had already gone through; the agent just didn't know it. Shopify doesn't deduplicate refunds. That's supposed to be the client's responsibility.

I wrote it down. Called it bad day #22.

Then I kept writing. Every time an AI agent broke something on a real e-commerce store — duplicate fulfillments, silent token expiry, infinite webhook loops, ghost draft orders piling up. I got to 31 before I stopped cataloguing and started building.

**What I built: MurtAPI**

A gateway that sits between AI agents and commerce APIs. The agent sends a standard request. The gateway wraps it in:

- **Idempotency** — same operation key = same result returned, never re-executed
- **Auth vault** — credentials stored encrypted, refreshed before expiry, injected per request
- **Webhook dedup** — HMAC validated, atomically deduplicated by event ID before forwarding
- **Loop detector** — 10 identical ops in 60 seconds = `LOOP_DETECTED`, agent halted
- **Rate limiter** — Shopify GraphQL cost budgeting with mathematical queue-and-wait
- **Error normalization** — one error shape across 16 APIs

The agent never manages credentials, never implements deduplication, never thinks about rate limiting. It just gets clean responses.

**Current state:**

- Live at murtapi.com
- 16 APIs: Shopify, Stripe, Klaviyo, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive, and more
- MCP server included — Claude can use it as a native tool
- Developer dashboard: usage charts, API key management, credential health monitoring
- Free beta, no credit card
- Solo. Deployed on Railway + Vercel + Supabase.

**Revenue:** $0 (beta). Billing integration is next.

**What I want:**

- Someone building AI agents on Shopify who wants to be the first real user
- Feedback on the "31 bad days" framing — does this hit for people building agents?
- Anyone who's shipped one of these incidents and wants to compare notes

The full 31 is at murtapi.com/blog. Bad day #4 (discount applied twice on retry) still surprises people.

murtapi.com
