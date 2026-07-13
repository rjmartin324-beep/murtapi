# Cold Outreach — AI Agent Builders & Automation Consultants

Target: Freelancers, consultants, and small teams building AI agents for e-commerce clients
Find them: Upwork (AI automation, Shopify automation), LinkedIn, AI Twitter/X community, n8n/Make communities

---

## Email 1: Positioning as infrastructure

**Subject:** Infrastructure layer for your e-commerce agent clients

Hey [Name],

If you're building AI agents for Shopify merchants, you're probably rebuilding the same infrastructure for every client: auth vault, rate limit handling, webhook dedup, idempotency.

MurtAPI is that infrastructure as a service. One API key. Your agents call it instead of Shopify/Klaviyo/Stripe directly. It handles auth, rate limits, retries, and error normalization automatically.

The value prop for your clients: production-safe agents without you spending 2 weeks on infrastructure per engagement.

Free beta at murtapi.com. Pre-built tool schemas for 16 APIs.

— Ryan

---

## Email 2: The conversation starter (bad days)

**Subject:** 31 ways AI agents fail in e-commerce (catalog)

Hey [Name],

Cataloged 31 failure modes I've seen in production AI agent deployments on Shopify. Figured you'd find it useful for client conversations.

The ones that cause the most damage:
- Shopify webhook loops that burn $400/night in LLM credits
- Silent OAuth token expiry that stops all agent operations mid-campaign
- Duplicate refunds from non-idempotent mutation retries
- Abandoned cart emails sent after the customer already checked out

Full list at murtapi.com/blog/31-ways-ai-agents-fail-ecommerce

Building MurtAPI to handle all of them at the gateway level. Free beta if you want to poke at it.

— Ryan

---

## Email 3: MCP ecosystem angle

**Subject:** @murtapi/mcp — new MCP server for e-commerce APIs

Hey [Name],

Just shipped @murtapi/mcp to npm — an MCP server that connects Claude to 16 e-commerce APIs with safety middleware built in.

Covers: Shopify Admin, Shopify Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive + 6 more.

Everything handled automatically: Shopify GraphQL rate limiting, OAuth vault, webhook dedup, mutation idempotency, loop detection, PII masking.

If you're building agent workflows for e-commerce clients, this replaces a few weeks of infrastructure work.

Free beta. 2-minute setup. murtapi.com/docs

— Ryan
