# Hacker News — Show HN Post

**Title:**
Show HN: MurtAPI – safety layer for AI agents on Shopify/Stripe/Klaviyo

---

**Body:**

AI agents break e-commerce in ways that are expensive and non-obvious. I documented 31 of them, then built the fix.

Bad day #22: Agent gets a rate limit on a refund mutation, retries, fires it twice. Shopify doesn't deduplicate refunds. $400 gone.

Bad day #7: Shopify guarantees at-least-once webhook delivery. Agent processes `orders/paid` twice. Customer gets two fulfillments and two confirmation emails.

Bad day #5: OAuth token expires silently mid-session. Agent retries with the dead token 47 times before anyone notices.

The pattern: these aren't agent logic bugs. They're infrastructure gaps that every agent has to solve independently — or doesn't, and pays for it.

MurtAPI is a gateway that handles all of this before the response reaches the agent:

- **Idempotency** — same mutation key replays the result, never re-executes
- **Auth vault** — credentials encrypted at rest, refreshed before expiry, injected per request
- **Webhook dedup** — HMAC validated + atomic event ID deduplication
- **Loop detector** — 10 identical ops in 60 seconds = `LOOP_DETECTED`, agent halted
- **Rate limiter** — Shopify GraphQL cost budgeting with mathematical queue-and-wait
- **Error normalization** — one clean error shape across 16 APIs

The agent makes one call. Gets a safe, normalized response. Never touches credentials or deduplication logic.

Supports 16 APIs at launch: Shopify Admin, Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive. Six more in progress (Meta Ads, GA4, TikTok Shop, Amazon SP-API, Loop Returns, Yotpo).

MCP server ships with it — Claude uses it as 4 native tools out of the box.

Free beta: https://murtapi.com
OpenAPI spec: https://murtapi.com/openapi.yaml
Full list of 31 bad days: https://murtapi.com/blog

---

**Likely questions:**

- "Why not fix the agent?" — Agents are stateless and don't own infrastructure. The same argument applies to why you don't put retry logic in your frontend.
- "Isn't this just an API gateway?" — API gateways handle routing and auth. MurtAPI handles idempotency state, credential vault, loop detection, and webhook dedup. Different problem space.
- "How are credentials secured?" — SHA-256 hashed API keys for MurtAPI auth. Store credentials encrypted in Supabase. Tokens never logged or returned in responses.
