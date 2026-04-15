# Hacker News — Show HN Post

**Title:**
Show HN: MurtAPI – A safety layer between AI agents and Shopify/Stripe/Klaviyo

---

**Body:**

I've been documenting what happens when AI agents actually operate e-commerce stores in production. I call them "bad days" — 31 specific failure modes I've either witnessed or caused.

Bad day #22: Agent gets a rate limit error. Retries. Fires the same refund twice. Customer gets refunded $400 twice. Shopify doesn't deduplicate refunds.

Bad day #5: OAuth token silently expires mid-session. Agent gets a 401. Retries with the same dead token 47 times. Support ticket arrives.

Bad day #7: Webhook fires. Agent processes it. Webhook fires again (Shopify guarantees at-least-once delivery). Agent processes it again. Customer gets two confirmation emails, one order, and a lot of confusion.

MurtAPI is a gateway that sits between the agent and the APIs and handles all of this at the infrastructure level:

- Idempotency: every mutation gets a key. Same key = same result, never re-executed.
- Auth vault: tokens are stored, refreshed, and injected. Agent never touches credentials.
- Webhook dedup: HMAC validated, event ID deduplicated before the agent sees it.
- Loop detector: same operation 10x in 60 seconds = LOOP_DETECTED, agent halted.
- Rate limiting: Shopify GraphQL cost budgeting with automatic queue-and-wait.
- Error normalization: one error shape regardless of which API failed.

Agent makes one call to MurtAPI. Gets back a clean, safe, normalized response. Never has to think about any of this.

Supports 16 APIs: Shopify Admin, Shopify Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive, and 6 more in beta (Meta Ads, GA4, TikTok Shop, Amazon SP-API, Loop Returns, Yotpo).

Also ships an MCP server so Claude can use it directly.

Free beta: https://murtapi.com
OpenAPI spec: https://murtapi.com/openapi.yaml

Happy to share the full list of 31 bad days if anyone's interested — most of them are non-obvious and have burned real businesses.

---

**Likely comments to prep for:**
- "Why not just fix the agent?" → Because agents are stateless and don't own infrastructure. This is the same reason you don't put retry logic in your frontend.
- "Isn't this just an API gateway?" → It's idempotency + auth vault + loop detection + webhook dedup. API gateways don't do any of this.
- "How do you handle credentials securely?" → SHA-256 hashed API keys, credentials encrypted at rest in Supabase, tokens never logged.
