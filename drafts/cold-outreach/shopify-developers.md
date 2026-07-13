# Cold Outreach — Shopify Developers & Agency Engineers

Target: Individual developers, technical leads, and engineers at Shopify apps, agencies, and dev shops
Find them: Shopify Partner directory, GitHub (shopify-api topics), r/shopify, Shopify Developer Forums

---

## Email 1: Pain-first (rate limits)

**Subject:** Shopify rate limits breaking your agent?

Hey [Name],

Quick one — are you dealing with Shopify's GraphQL cost bucket throttling your AI agent?

The issue isn't the rate limit itself. It's that most agents don't track the cost bucket across calls, so they retry immediately after hitting the limit and make it worse.

Built MurtAPI to fix this specifically: it tracks the cost budget per shop domain, queues requests mathematically, and agents never see a THROTTLED error.

Free beta right now. Takes 5 minutes to integrate if you're already calling Shopify's GraphQL API.

Worth a look? murtapi.com/docs

— Ryan

---

## Email 2: Technical credibility (bad days catalog)

**Subject:** Documented 31 ways AI agents fail on Shopify

Hey [Name],

Been cataloging the failure modes I've seen AI agents hit in production on Shopify/Stripe/Klaviyo workflows.

The one most developers don't see coming: webhook timing gaps. Stripe confirms payment before Shopify creates the order. If your agent acts on the Stripe event immediately and tries to fetch the Shopify order, it gets a 404. The order just doesn't exist yet.

The full list is at murtapi.com/blog/31-ways-ai-agents-fail-ecommerce — 31 failure modes with fixes.

MurtAPI handles most of them at the gateway level so agents don't need to implement them individually.

Building anything in this space? Happy to trade notes.

— Ryan

---

## Email 3: Direct offer (MCP server)

**Subject:** MCP server for Shopify + 15 other e-commerce APIs

Hey [Name],

If you're connecting Claude or another LLM to Shopify through MCP, we just shipped @murtapi/mcp on npm.

One MCP server. One key. Covers Shopify Admin, Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, and 8 more — with rate limit management, auth vault, webhook dedup, and idempotency enforcement built in.

No need to handle Shopify's GraphQL cost system yourself. No more silent token expiry. Duplicate webhooks handled before they reach your agent.

Free beta. npm install @murtapi/mcp. Config takes 2 minutes.

Docs: murtapi.com/docs

— Ryan
