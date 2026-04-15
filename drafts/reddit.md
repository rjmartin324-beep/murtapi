# Reddit Posts

---

## r/shopify

**Title:** Built a safety layer for AI agents after watching one double-refund a customer $400

**Body:**

Long story short: AI agent hit a Shopify rate limit, retried, fired the same refund mutation twice. $400 gone. Shopify doesn't deduplicate refunds.

I've been documenting failure modes like this — I'm up to 31 specific ways AI agents break on Shopify. Some highlights:

- **Bad day #22:** Double refund (above). No recovery.
- **Bad day #7:** Shopify webhooks fire twice by design (at-least-once delivery). Agent processes the order.created event twice. Customer gets two confirmation emails.
- **Bad day #5:** OAuth token silently expires. Agent retries with the dead token 47 times. 47 API calls wasted before anyone notices.
- **Bad day #17:** Agent creates a draft order, gets interrupted, never completes it. Draft sits open forever. Merchant's dashboard fills up with ghost orders.
- **Bad day #21:** Webhook fires → agent calls another API → that API fires a webhook → agent calls Shopify → Shopify fires a webhook. Infinite loop. $$$$ in API credits.

I built MurtAPI to fix all of these at the infrastructure layer. It's a gateway between your AI agent and Shopify (and 15 other commerce APIs). Handles idempotency, auth, webhook dedup, loop detection, rate limiting, and error normalization.

Free beta at murtapi.com. Would love feedback from anyone who's built or is building AI automations on Shopify — especially if you've hit any of these.

Full list of 31 bad days: murtapi.com/blog

---

## r/LangChain

**Title:** Built an API gateway specifically for AI agents operating e-commerce stores — MCP server included

**Body:**

If you're building LangChain agents that touch Shopify, Stripe, or any commerce API, you've probably run into at least one of these:

- Agent retries a mutation and creates a duplicate order/refund/fulfillment
- Rate limit error → exponential backoff → still rate limited because the bucket model is wrong
- Webhook fires, agent processes it, webhook fires again (at-least-once delivery), agent processes it again
- OAuth token expires silently, agent loops on 401s

I documented 31 of these failure modes across real e-commerce deployments. Then built MurtAPI — a gateway that handles all of them before your agent ever sees the response.

**What it does:**
- Idempotency middleware — same mutation key = result replayed, never re-executed
- Auth vault — credentials stored and refreshed automatically, injected per request
- Webhook dedup — HMAC validated + event ID deduplicated
- Loop detector — 10 identical operations in 60 seconds = LOOP_DETECTED error, agent halted
- Shopify GraphQL cost budgeting with automatic queue-and-wait
- One normalized error shape across 16 APIs

**MCP server ships with it** — if you're using Claude as your agent backbone, MurtAPI registers as 4 native tools: proxy_request, validate_webhook, audit_credentials, check_mutation_safety.

OpenAPI spec at murtapi.com/openapi.yaml — easy to wrap with LangChain's OpenAPIChain or generate a custom toolkit from it.

Python LangChain adapter coming soon (building it now).

Free beta: murtapi.com
GitHub: github.com/rjmartin324-beep/murtapi-gateway

Happy to answer questions about any of the failure modes — some of them are genuinely nasty edge cases.
