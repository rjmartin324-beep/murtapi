# Product Hunt Listing

**Name:** MurtAPI

**Tagline:** The safety layer between AI agents and commerce APIs

**Description:**

AI agents break e-commerce in ways that cost real money: double refunds, duplicate fulfillments, dead auth tokens, runaway webhook loops. These aren't bugs in the agent logic — they're infrastructure gaps that every agent team rebuilds from scratch (or ships without).

MurtAPI fixes them at the gateway layer, before the agent ever sees the response.

**What it does:**
→ **Idempotency** — every mutation is safe to retry. Same key = cached result, never re-executed.
→ **Auth vault** — credentials stored encrypted, refreshed before expiry, injected per request. Agent never touches tokens.
→ **Webhook dedup** — HMAC validated + atomic event ID dedup. Your agent sees each event exactly once.
→ **Loop detector** — same operation 10× in 60 seconds → `LOOP_DETECTED`. Agent halted before damage compounds.
→ **Rate limiter** — Shopify GraphQL cost budgeting with queue-and-wait. No more 429 cascades.
→ **Draft order TTL** — agent-created draft orders auto-cancelled after 30 minutes.
→ **Error normalization** — one clean error shape from 16 different APIs.

16 APIs: Shopify Admin, Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive, Meta Ads, GA4, TikTok Shop, Amazon SP-API, Loop Returns, Yotpo.

**MCP server included** — Claude registers MurtAPI as 4 native tools: `proxy_request`, `validate_webhook`, `audit_credentials`, `check_mutation_safety`.

Free beta. No credit card. Developer dashboard at murtapi.com.

---

**Maker comment:**

Hey PH — I'm Ryan, solo founder.

I built this after watching an AI agent double-refund a Shopify order. $400, no recovery. The agent retried a timed-out mutation — Shopify doesn't deduplicate refunds, and the agent had no memory that it had already succeeded.

So I built the layer that has memory.

MurtAPI wraps every commerce API call in idempotency, auth management, rate limiting, and error normalization. Your agent makes one call, gets back a safe, clean response. Infrastructure handled.

I documented 31 failure modes on the blog — most of them are non-obvious and have burned real merchants. Would love feedback from anyone shipping AI automations on Shopify.

Free beta: murtapi.com/blog

AMA.

---

**Gallery captions:**
1. "One key. Every commerce API your agent needs."
2. "Loop detected — agent halted before damage compounds"
3. "Same webhook delivered twice. Agent sees it once."
4. "Dashboard — usage, API keys, credential health at a glance"
5. "16 APIs. One normalized error shape."
