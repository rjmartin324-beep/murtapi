# Product Hunt Listing

**Name:** MurtAPI

**Tagline:** The safety layer between AI agents and commerce APIs

**Description:**
AI agents break e-commerce in ways that are expensive, embarrassing, and non-obvious.

Double refunds. Duplicate fulfillments. Dead OAuth tokens. Runaway loops burning API credits. Shopify webhooks firing twice (by design) and agents processing them twice.

MurtAPI is a gateway that fixes all of this at the infrastructure level — before your agent ever sees the response.

**What it does:**
→ Idempotency — mutations are safe to retry. Webhooks are deduplicated. Same action never fires twice.
→ Auth vault — credentials stored, refreshed, injected automatically. Agents never touch tokens.
→ Loop detector — same operation 10x in 60 seconds? Halted with LOOP_DETECTED before damage is done.
→ Rate limiter — Shopify GraphQL cost budgeting with automatic queue-and-wait.
→ Error normalizer — one clean error shape from 16 different APIs.
→ Draft order TTL — orphaned draft orders auto-cancelled after 30 minutes.

**16 APIs supported:** Shopify, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive, Meta Ads, GA4, TikTok Shop, Amazon SP-API, Loop Returns, Yotpo.

Also ships an **MCP server** — Claude can use MurtAPI as a tool out of the box.

Free beta. No credit card. Developer dashboard at murtapi.com.

---

**First comment (from maker):**

Hey Product Hunt 👋

I'm Ryan, solo founder of Murt.

I built this after watching an AI agent fire a double-refund on a real Shopify store. $400 gone, no way to recover it. Shopify doesn't deduplicate refunds — that's the agent's job. But agents are stateless. They don't track what they've already done.

So I built the layer that does.

MurtAPI wraps any commerce API call in idempotency, auth management, rate limiting, and error normalization. Your agent makes one call. Gets back a safe, clean response. Never has to think about infrastructure.

It's in free beta right now. I'd love feedback from anyone building AI automations on Shopify, or anyone who's hit one of these failure modes in production.

Full list of the 31 bad days I'm fixing: murtapi.com/blog

AMA 🙏

---

**Gallery captions:**
1. "One API key. Every commerce API your agent needs."
2. "Loop detected — agent halted before damage is done"
3. "Idempotency built in. Same webhook, processed once."
4. "Developer dashboard — usage, keys, credential health"
5. "16 APIs. One normalized error shape."
