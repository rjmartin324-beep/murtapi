# RapidAPI Marketplace Listing
# Submit at: rapidapi.com/provider — "Add New API"

## API Name
MurtAPI

## Tagline
Safety layer for AI agents operating commerce APIs

## Category
eCommerce / Tools / Developer Tools

## Description (short — for cards)
Connect AI agents to Shopify, Stripe, Klaviyo, and 13 more commerce APIs with built-in safety middleware. Prevents double charges, broken auth, and runaway loops.

## Description (full)
MurtAPI is a unified gateway that sits between AI agents and commerce APIs. When agents operate e-commerce stores, they fail in 31 documented ways — double refunds, expired tokens, duplicate webhooks, infinite loops. MurtAPI prevents all of these at the infrastructure layer.

**What every API call gets:**
- **Idempotency** — same mutation never fires twice, even on retry
- **Auth vault** — credentials stored, refreshed, and injected automatically
- **Loop detection** — 10 identical operations in 60 seconds = halted
- **Rate limiting** — Shopify GraphQL cost budgeting with automatic queue-and-wait
- **Error normalization** — one clean error shape from 16 different APIs
- **Webhook dedup** — HMAC validated and deduplicated before your agent sees it

**16 supported APIs:**
Shopify Admin, Shopify Storefront, Klaviyo, ShipStation, ShipBob, Gorgias, Recharge, Stripe, Postscript, Attentive, Meta Ads, Google GA4, TikTok Shop, Amazon SP-API, Loop Returns, Yotpo

**MCP server included** — native Claude Desktop integration via `npx @murt/mcp-server`

## Base URL
https://api.murtapi.com

## Authentication
Bearer token — get your key at murtapi.com/dashboard

## Endpoints to list:
1. POST /proxy — Proxy any API call
2. GET /audit/credentials — Credential health check
3. GET /usage — 7-day usage statistics
4. GET /shops — List connected Shopify stores
5. GET /health — Gateway health check

## Pricing
Free (beta)

## Website
https://murtapi.com

## Documentation
https://murtapi.com/openapi.yaml
