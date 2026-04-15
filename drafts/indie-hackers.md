# Indie Hackers Post

**Title:** I documented 31 ways AI agents break e-commerce, then built the fix

---

**Body:**

Six months ago I watched an AI agent double-refund a Shopify order. $400. Gone. No recovery.

The agent hit a rate limit, retried, and fired the same refund mutation twice. Shopify doesn't deduplicate refunds — that's not their job. It's supposed to be the agent's job. But the agent was stateless and had no idea it had already succeeded.

That was bad day #22 on my list.

I started writing them down. Every time an AI agent broke something on a real e-commerce store — double charges, duplicate fulfillments, dead auth tokens, infinite webhook loops, draft orders left open forever. I got to 31 before I started building.

**What I built: MurtAPI**

A gateway that sits between AI agents and commerce APIs. The agent makes one call to MurtAPI. The gateway handles:

- Idempotency (same action never fires twice — even across retries)
- Auth vault (tokens stored, refreshed, injected — agent never touches credentials)
- Webhook dedup (HMAC validated + deduplicated before the agent sees it)
- Loop detection (same operation 10x in 60 seconds = halted)
- Rate limiting (Shopify GraphQL cost budgeting with queue-and-wait)
- Error normalization (one clean error shape across 16 APIs)

**Where it's at:**

- Live at murtapi.com
- 16 APIs: Shopify, Stripe, Klaviyo, ShipStation, and 12 more
- MCP server ships with it — Claude can use it as a native tool
- Developer dashboard with usage charts, API key management, credential health
- Free beta (no credit card)
- Solo built, deployed on Railway + Vercel + Supabase

**Revenue:** $0 (beta). Working on Stripe integration next.

**What I'm looking for:**

- Anyone building AI agents on Shopify — want to be my first real user
- Feedback on the 31 bad days framing — does this resonate with you?
- Anyone who's hit one of these failure modes and wants to commiserate

The full list of bad days is at murtapi.com/blog. Some of them are nasty.

murtapi.com — free to sign up.
