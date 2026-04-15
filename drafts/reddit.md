# Reddit Posts

---

## r/shopify

**Title:** Built a safety layer for AI agents after one double-refunded a customer $400

**Body:**

An AI agent hit a rate limit on a refund mutation, retried, fired the same refund twice. $400 gone. Shopify doesn't deduplicate refunds — that's supposed to be the client's job.

That sent me down a rabbit hole. I've now documented 31 specific ways AI agents fail on Shopify:

- **#22 — Double refund.** Above. No recovery path.
- **#7 — Webhook duplicate.** Shopify guarantees at-least-once delivery. Agent processes `orders/paid` twice. Customer gets two confirmation emails and two fulfillments.
- **#5 — Silent token expiry.** OAuth token revoked mid-session. Agent loops on 401s with the dead token 47 times before anyone notices.
- **#17 — Ghost draft orders.** Agent creates a draft order and gets interrupted. Draft sits open forever. After a week: hundreds of zombie orders pinning your best-selling SKU as "reserved."
- **#21 — Webhook loop.** Agent action triggers a Shopify webhook that triggers the agent again. Infinite loop. Four-figure API bill by morning.

I built [MurtAPI](https://murtapi.com) to fix all of these at the infrastructure layer — between the agent and Shopify, before the agent ever sees the response.

Handles idempotency, auth vault, webhook dedup, loop detection, rate limiting, and error normalization. 16 APIs in the first version.

Free beta, no credit card. Full list of 31 bad days at murtapi.com/blog.

If you're building anything AI-automated on Shopify, I'd love to know which of these you've hit.

---

## r/LangChain

**Title:** Built an API gateway specifically for AI agents on commerce APIs — MCP server included

**Body:**

If you're building LangChain agents on Shopify, Stripe, or Klaviyo, you've probably hit at least one of these:

- Agent retries a timed-out mutation — creates a duplicate order, refund, or fulfillment
- Webhook fires twice (at-least-once delivery is documented behavior) — agent processes it twice
- Rate limit → exponential backoff → still rate limited because Shopify's cost bucket model works differently than per-second limits
- OAuth token expires, agent burns retries on dead credentials

I documented 31 failure modes across real deployments, then built [MurtAPI](https://murtapi.com) — a gateway that handles all of them before your agent sees the response.

**What it does:**
- Idempotency middleware — same mutation key = result replayed, never re-executed
- Auth vault — credentials encrypted, refreshed before expiry, injected per request
- Webhook dedup — HMAC validated + atomic event ID dedup
- Loop detector — 10 identical operations in 60 seconds = `LOOP_DETECTED`, agent halted
- Shopify GraphQL cost budgeting with queue-and-wait
- Normalized error shape across 16 APIs

**For LangChain specifically:** the OpenAPI spec is at murtapi.com/openapi.yaml — works directly with `OpenAPIChain` or any OpenAPI-to-toolkit generator. Python SDK in progress.

**MCP server ships with it** — if you're on Claude, MurtAPI registers as 4 native tools (`proxy_request`, `validate_webhook`, `audit_credentials`, `check_mutation_safety`).

Free beta: murtapi.com

Happy to go deep on any of the failure modes — some of the rate limiting edge cases are genuinely nasty.
