# MCP Registry Submission
# PR to: https://github.com/modelcontextprotocol/servers
# Add this entry to README.md under "Community Servers"

## Entry to add to the servers list:

### 🛒 Commerce & E-commerce

- **[MurtAPI](https://github.com/rjmartin324-beep/murtapi-gateway)** - Safety layer for AI agents operating e-commerce stores. Connects to 16 commerce APIs (Shopify, Stripe, Klaviyo, ShipStation, and more) with built-in idempotency, auth vault, loop detection, rate limiting, and error normalization. `npx @murt/mcp-server`

---

# PR description to use:

## Add MurtAPI MCP server

Adds MurtAPI to the community servers list under Commerce & E-commerce.

**Server:** `@murt/mcp-server`
**Install:** `npx @murt/mcp-server`
**npm:** https://www.npmjs.com/package/@murt/mcp-server
**Homepage:** https://murtapi.com
**GitHub:** https://github.com/rjmartin324-beep/murtapi-gateway

**Tools (4):**
- `proxy_request` — Call any of 16 commerce APIs (Shopify, Stripe, Klaviyo, etc.) with full safety middleware
- `audit_credentials` — Check API token health before a session
- `check_mutation_safety` — Verify a retry won't cause double-charges or duplicates
- `get_usage` — 7-day API call statistics

**Why it's useful for MCP users:**
AI agents operating e-commerce stores fail in 31 documented ways — double refunds, duplicate fulfillments, runaway loops, silently expired auth tokens. MurtAPI prevents all of these at the infrastructure layer so agents don't have to handle them individually.

Free beta at murtapi.com.
