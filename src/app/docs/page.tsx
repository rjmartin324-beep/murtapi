import MotionFooter from "@/components/MotionFooter";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MurtAPI Docs — API Reference",
  description: "Complete documentation for MurtAPI: authentication, all 16 commerce APIs, error codes, rate limits, and quick start guide.",
};

const APIS = [
  {
    id: "shopify-admin",
    name: "Shopify Admin API",
    status: "live",
    baseUrl: "https://{shop}.myshopify.com/admin/api/2025-01",
    auth: "OAuth",
    notes: "Full store management. GraphQL + REST. Cost-based rate limiting managed automatically.",
    endpoints: ["GET /orders.json", "POST /orders/{id}/refunds.json", "GET /products.json", "POST /draft_orders.json"],
  },
  {
    id: "shopify-storefront",
    name: "Shopify Storefront API",
    status: "live",
    baseUrl: "https://{shop}.myshopify.com/api/2025-01",
    auth: "Storefront Token",
    notes: "Customer-facing GraphQL. Per-IP rate limiting. No admin scopes required.",
    endpoints: ["POST /graphql.json (cart, checkout, products)"],
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    status: "live",
    baseUrl: "https://a.klaviyo.com/api",
    auth: "Private API Key",
    notes: "Email + SMS platform. Profile lookups, event tracking, list management.",
    endpoints: ["GET /profiles", "POST /events", "GET /lists", "POST /profile-subscriptions"],
  },
  {
    id: "shipstation",
    name: "ShipStation",
    status: "live",
    baseUrl: "https://ssapi.shipstation.com",
    auth: "Basic (API Key + Secret)",
    notes: "Fulfillment and shipping. Thin webhooks are auto-enriched via resource_url fetch.",
    endpoints: ["GET /orders", "POST /orders/createorder", "GET /shipments"],
  },
  {
    id: "shipbob",
    name: "ShipBob",
    status: "live",
    baseUrl: "https://api.shipbob.com/1.0",
    auth: "Bearer Token",
    notes: "3PL fulfillment. Inventory sync and order creation.",
    endpoints: ["GET /order", "POST /order", "GET /inventory"],
  },
  {
    id: "gorgias",
    name: "Gorgias",
    status: "live",
    baseUrl: "https://{account}.gorgias.com/api",
    auth: "Basic",
    notes: "Customer support platform. Ticket creation, customer lookups.",
    endpoints: ["GET /tickets", "POST /tickets", "GET /customers"],
  },
  {
    id: "recharge",
    name: "Recharge",
    status: "live",
    baseUrl: "https://api.rechargeapps.com",
    auth: "X-Recharge-Access-Token",
    notes: "Subscription management. Webhook dedup is critical — Recharge fires duplicates.",
    endpoints: ["GET /subscriptions", "POST /subscriptions/{id}/cancel", "GET /customers"],
  },
  {
    id: "stripe",
    name: "Stripe",
    status: "live",
    baseUrl: "https://api.stripe.com/v1",
    auth: "Bearer (Secret Key)",
    notes: "Payments. All POST mutations get idempotency keys automatically. Never double-charges.",
    endpoints: ["POST /payment_intents", "POST /refunds", "GET /customers", "POST /subscriptions"],
  },
  {
    id: "postscript",
    name: "Postscript",
    status: "live",
    baseUrl: "https://api.postscript.io/api/v2",
    auth: "Bearer Token",
    notes: "SMS marketing. Subscriber management and campaign sending.",
    endpoints: ["GET /subscribers", "POST /subscribers", "GET /keywords"],
  },
  {
    id: "attentive",
    name: "Attentive",
    status: "live",
    baseUrl: "https://api.attentivemobile.com",
    auth: "Bearer Token",
    notes: "SMS + email marketing. Custom attribute updates and subscriber sync.",
    endpoints: ["POST /me/custom-attributes", "POST /subscriptions", "GET /subscribers"],
  },
  {
    id: "meta-ads",
    name: "Meta Ads",
    status: "soon",
    baseUrl: "https://graph.facebook.com/v19.0",
    auth: "OAuth 2.0",
    notes: "Facebook + Instagram ad management. Requires Facebook developer app.",
    endpoints: ["GET /{account_id}/campaigns", "POST /{account_id}/adsets"],
  },
  {
    id: "google-ga4",
    name: "Google GA4",
    status: "soon",
    baseUrl: "https://analyticsdata.googleapis.com/v1beta",
    auth: "OAuth 2.0",
    notes: "Analytics reporting. Requires Google Cloud project.",
    endpoints: ["POST /properties/{id}:runReport"],
  },
  {
    id: "tiktok-shop",
    name: "TikTok Shop",
    status: "soon",
    baseUrl: "https://open-api.tiktokglobalshop.com",
    auth: "OAuth 2.0",
    notes: "TikTok Shop product and order management. Requires TikTok developer approval.",
    endpoints: ["GET /products/search", "GET /orders/search"],
  },
  {
    id: "amazon-sp",
    name: "Amazon SP-API",
    status: "soon",
    baseUrl: "https://sellingpartnerapi-na.amazon.com",
    auth: "LWA OAuth",
    notes: "Seller Central automation. Orders, inventory, FBA. Requires Amazon LWA app.",
    endpoints: ["GET /orders/v0/orders", "GET /fba/inventory/v1/summaries"],
  },
  {
    id: "loop-returns",
    name: "Loop Returns",
    status: "soon",
    baseUrl: "https://api.loopreturns.com/api/v1",
    auth: "X-Authorization Token",
    notes: "Returns and exchanges platform. Requires Loop partner account.",
    endpoints: ["GET /returns", "POST /returns/{id}/approve"],
  },
  {
    id: "yotpo",
    name: "Yotpo",
    status: "soon",
    baseUrl: "https://api.yotpo.com",
    auth: "Bearer Token",
    notes: "Reviews and loyalty. Requires Yotpo API key.",
    endpoints: ["GET /v1/reviews", "POST /core/commerce/v3/points/adjust"],
  },
];

const ERROR_CODES = [
  { code: "RATE_LIMITED",       http: "429", retryable: true,  description: "Shopify GraphQL cost bucket exhausted. MurtAPI queues and retries automatically. You only see this if you bypass the gateway." },
  { code: "AUTH_EXPIRED",       http: "401", retryable: false, description: "API credential is expired or revoked. Check credential health via /audit/credentials. Re-add the credential in your dashboard." },
  { code: "AUTH_INVALID",       http: "401", retryable: false, description: "Invalid MurtAPI key. Verify your Authorization: Bearer header." },
  { code: "NOT_FOUND",          http: "404", retryable: false, description: "The requested resource does not exist on the downstream API." },
  { code: "DUPLICATE_ACTION",   http: "409", retryable: false, description: "Idempotency replay — this exact request was already processed. The original response is returned." },
  { code: "MUTATION_UNSAFE",    http: "422", retryable: false, description: "This mutation is not safe to retry without an idempotency key. Add idempotencyKey to your request body." },
  { code: "DISCOUNT_CONFLICT",  http: "409", retryable: false, description: "Same discount code applied to the same target within 30 seconds, or Shopify returned a discount error in an HTTP 200 response." },
  { code: "LOOP_DETECTED",      http: "429", retryable: false, description: "The same operation was called 10+ times in 60 seconds. Indicates a runaway agent loop. Halt and re-evaluate." },
  { code: "VALIDATION_ERROR",   http: "400", retryable: false, description: "Missing or invalid request fields. Check the request body against the ProxyRequest schema." },
  { code: "DOWNSTREAM_ERROR",   http: "502", retryable: true,  description: "Network error reaching the downstream API. The API may be temporarily unavailable." },
  { code: "ACTION_REQUIRED",    http: "200", retryable: false, description: "Request completed but requires manual action (e.g. Shopify returned success with embedded warnings)." },
  { code: "UNKNOWN",            http: "500", retryable: false, description: "Unexpected internal error. Contact support@murtapi.com with the request ID." },
];

function CodeBlock({ code, lang = "bash" }: { code: string; lang?: string }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/50">
        <span className="w-2 h-2 rounded-full bg-zinc-700" />
        <span className="text-xs font-mono text-zinc-500">{lang}</span>
      </div>
      <pre className="p-5 text-xs font-mono text-zinc-300 leading-relaxed overflow-x-auto whitespace-pre">{code}</pre>
    </div>
  );
}

function SectionAnchor({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-2xl font-bold text-white mt-16 mb-6 scroll-mt-20">
      {children}
    </h2>
  );
}

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">

      {/* Nav */}
      <nav className="border-b border-zinc-800 px-6 py-4 sticky top-0 z-50 bg-[#09090b]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <a href="/" className="text-xl font-bold tracking-tight text-white">MurtAPI</a>
            <span className="text-zinc-700 hidden sm:block">·</span>
            <span className="text-zinc-400 text-sm hidden sm:block">Documentation</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="/blog" className="text-sm text-zinc-500 hover:text-white transition-colors hidden sm:block">Blog</a>
            <a href="https://github.com/rjmartin324-beep/murtapi-gateway" className="text-sm text-zinc-500 hover:text-white transition-colors hidden sm:block font-mono">GitHub</a>
            <a href="#waitlist" className="text-sm bg-white text-black px-4 py-2 rounded-full font-medium hover:bg-zinc-200 transition-colors">
              Get API Key
            </a>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-12 flex gap-12">

        {/* Sidebar */}
        <aside className="hidden lg:block w-52 shrink-0">
          <div className="sticky top-24 space-y-1">
            <p className="text-xs text-zinc-600 uppercase tracking-widest font-mono mb-4">Contents</p>
            {[
              ["quick-start", "Quick Start"],
              ["authentication", "Authentication"],
              ["proxy-request", "Making Requests"],
              ["api-reference", "API Reference"],
              ["error-codes", "Error Codes"],
              ["rate-limits", "Rate Limits"],
              ["idempotency", "Idempotency"],
              ["mcp-server", "MCP Server"],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`} className="block text-sm text-zinc-500 hover:text-zinc-200 transition-colors py-1">
                {label}
              </a>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">

          <div className="mb-12">
            <div className="inline-block mb-4 px-3 py-1 bg-zinc-800 border border-zinc-700 rounded-full text-xs text-zinc-400 font-mono tracking-wide">
              v0.3.0 — FREE BETA
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">MurtAPI Documentation</h1>
            <p className="text-zinc-400 text-lg leading-relaxed max-w-2xl">
              The safety layer between AI agents and commerce APIs. One gateway. 16 APIs. Idempotency, auth vault, loop detection, and error normalization — handled at infrastructure level.
            </p>
          </div>

          {/* Quick Start */}
          <SectionAnchor id="quick-start">Quick Start</SectionAnchor>
          <p className="text-zinc-400 mb-6 leading-relaxed">
            Get a free API key at <a href="https://murtapi.com/dashboard" className="text-zinc-200 underline underline-offset-2">murtapi.com/dashboard</a>.
            No credit card. Takes 30 seconds. Then make your first call:
          </p>
          <CodeBlock lang="bash" code={`curl -X POST https://api.murtapi.com/proxy \\
  -H "Authorization: Bearer murtapi_key_your_key_here" \\
  -H "X-Shop-Domain: your-store.myshopify.com" \\
  -H "Content-Type: application/json" \\
  -d '{
    "api": "shopify-admin",
    "method": "POST",
    "path": "/graphql.json",
    "body": {
      "query": "{ orders(first: 5) { edges { node { id name totalPrice } } } }"
    }
  }'`} />

          <p className="text-zinc-500 mt-4 mb-6 text-sm">Same call with an idempotency key (safe to retry without double-processing):</p>
          <CodeBlock lang="bash" code={`curl -X POST https://api.murtapi.com/proxy \\
  -H "Authorization: Bearer murtapi_key_your_key_here" \\
  -H "X-Shop-Domain: your-store.myshopify.com" \\
  -H "Content-Type: application/json" \\
  -d '{
    "api": "shopify-admin",
    "method": "POST",
    "path": "/orders/12345/refunds.json",
    "body": {
      "refund": { "note": "Customer request", "transactions": [...] }
    },
    "idempotencyKey": "refund_order_12345_20250414"
  }'`} />

          <div className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              { label: "Python (LangChain)", code: 'pip install "murtapi[langchain]"' },
              { label: "Python (CrewAI)", code: 'pip install "murtapi[crewai]"' },
              { label: "MCP Server", code: "npx @murt/mcp-server" },
            ].map(item => (
              <div key={item.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-500 font-mono mb-2">{item.label}</p>
                <code className="text-sm text-green-400 font-mono">{item.code}</code>
              </div>
            ))}
          </div>

          {/* Authentication */}
          <SectionAnchor id="authentication">Authentication</SectionAnchor>
          <p className="text-zinc-400 mb-4 leading-relaxed">
            All requests require a MurtAPI key in the Authorization header. Keys are prefixed <code className="text-zinc-300 font-mono text-sm bg-zinc-800 px-1.5 py-0.5 rounded">murtapi_key_</code> and scoped to your account.
          </p>
          <CodeBlock lang="http" code={`Authorization: Bearer murtapi_key_your_key_here`} />
          <div className="mt-6 bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 space-y-3">
            <p className="text-sm font-semibold text-white">Auth vault — how downstream credentials work</p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Your agent never holds Shopify, Klaviyo, or Stripe tokens. You add them once in the dashboard. MurtAPI stores them encrypted, injects them per-request, and monitors their health. When a token expires, you get an email alert 7 days in advance. If it expires without renewal, you get an immediate alert.
            </p>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Test credential health anytime:
            </p>
            <CodeBlock lang="bash" code={`curl https://api.murtapi.com/audit/credentials \\
  -H "Authorization: Bearer murtapi_key_your_key_here"`} />
          </div>

          {/* Making Requests */}
          <SectionAnchor id="proxy-request">Making Requests</SectionAnchor>
          <p className="text-zinc-400 mb-6">All API calls go through a single endpoint: <code className="text-zinc-300 font-mono text-sm bg-zinc-800 px-1.5 py-0.5 rounded">POST /proxy</code></p>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden mb-6">
            <div className="px-5 py-3 border-b border-zinc-800">
              <p className="text-xs text-zinc-500 font-mono uppercase tracking-wide">Request body (ProxyRequest)</p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Field</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Type</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Required</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Description</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["api", "string (enum)", "yes", "API identifier — see API Reference below"],
                  ["method", "GET | POST | PUT | DELETE | PATCH", "yes", "HTTP method"],
                  ["path", "string", "yes", "API path relative to base URL"],
                  ["body", "object", "no", "Request body for POST/PUT/PATCH"],
                  ["headers", "object", "no", "Additional headers to forward"],
                  ["idempotencyKey", "string", "no", "Unique key for safe retries and webhook dedup"],
                ].map(([field, type, req, desc]) => (
                  <tr key={field as string} className="border-b border-zinc-800/50 last:border-0">
                    <td className="px-5 py-3 font-mono text-green-400 text-xs">{field}</td>
                    <td className="px-5 py-3 text-zinc-500 text-xs">{type}</td>
                    <td className="px-5 py-3 text-xs">
                      <span className={`font-mono text-xs ${req === "yes" ? "text-zinc-200" : "text-zinc-600"}`}>{req}</span>
                    </td>
                    <td className="px-5 py-3 text-zinc-400 text-xs">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-zinc-500 text-sm mb-2">For Shopify calls, also send:</p>
          <CodeBlock lang="http" code={`X-Shop-Domain: your-store.myshopify.com`} />

          {/* API Reference */}
          <SectionAnchor id="api-reference">API Reference</SectionAnchor>
          <p className="text-zinc-400 mb-6">16 APIs. All routed through <code className="text-zinc-300 font-mono text-sm bg-zinc-800 px-1.5 py-0.5 rounded">POST /proxy</code> with the <code className="text-zinc-300 font-mono text-sm bg-zinc-800 px-1.5 py-0.5 rounded">api</code> field set to the identifier below.</p>

          <div className="space-y-4">
            {APIS.map((api) => (
              <div key={api.id} className={`border rounded-xl overflow-hidden ${api.status === "soon" ? "border-zinc-800/60 opacity-70" : "border-zinc-800"}`}>
                <div className="flex items-center justify-between px-5 py-4 bg-zinc-900/40">
                  <div className="flex items-center gap-3">
                    <code className="text-sm font-mono text-green-400">{api.id}</code>
                    <span className="text-zinc-300 text-sm font-medium">{api.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-zinc-500">{api.auth}</span>
                    <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
                      api.status === "live"
                        ? "border-green-900/50 text-green-400 bg-green-950/30"
                        : "border-zinc-800 text-zinc-600"
                    }`}>{api.status}</span>
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-zinc-800/50">
                  <p className="text-zinc-400 text-sm mb-3">{api.notes}</p>
                  <div className="flex flex-wrap gap-2">
                    {api.endpoints.map(ep => (
                      <code key={ep} className="text-xs font-mono text-zinc-500 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded">{ep}</code>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Error Codes */}
          <SectionAnchor id="error-codes">Error Codes</SectionAnchor>
          <p className="text-zinc-400 mb-6 leading-relaxed">
            Every error from every API returns the same shape. Your agent handles one format regardless of which downstream service failed.
          </p>
          <CodeBlock lang="json" code={`{
  "code": "MUTATION_UNSAFE",
  "message": "refundCreate on shopify-admin is not safe to retry — use an idempotencyKey.",
  "api": "shopify-admin",
  "retryable": false,
  "retryAfterMs": null,
  "raw": { ... }  // original downstream error, for debugging
}`} />
          <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Code</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">HTTP</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Retryable</th>
                  <th className="text-left px-5 py-3 text-zinc-500 font-mono text-xs">Description</th>
                </tr>
              </thead>
              <tbody>
                {ERROR_CODES.map(({ code, http, retryable, description }) => (
                  <tr key={code} className="border-b border-zinc-800/50 last:border-0">
                    <td className="px-5 py-3 font-mono text-amber-400 text-xs whitespace-nowrap">{code}</td>
                    <td className="px-5 py-3 font-mono text-zinc-400 text-xs">{http}</td>
                    <td className="px-5 py-3 text-xs">
                      <span className={`font-mono ${retryable ? "text-green-400" : "text-zinc-600"}`}>{retryable ? "yes" : "no"}</span>
                    </td>
                    <td className="px-5 py-3 text-zinc-400 text-xs leading-relaxed">{description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Rate Limits */}
          <SectionAnchor id="rate-limits">Rate Limits</SectionAnchor>
          <p className="text-zinc-400 mb-6 leading-relaxed">
            MurtAPI handles all rate limiting automatically. You should never need to implement rate limit logic in your agent.
          </p>
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            {[
              {
                api: "Shopify Admin (GraphQL)",
                model: "Cost bucket",
                detail: "1,000 units per store. Refills at 50/sec. MurtAPI tracks cost per shop domain and queues calls that would exceed the budget.",
              },
              {
                api: "Shopify Admin (REST)",
                model: "Leaky bucket",
                detail: "40 requests/second per store. MurtAPI tracks the X-Shopify-Shop-Api-Call-Limit header and adds back-pressure.",
              },
              {
                api: "Klaviyo",
                model: "Per-second",
                detail: "10 requests/second. MurtAPI queues calls and spreads them across seconds automatically.",
              },
              {
                api: "Stripe",
                model: "Per-second",
                detail: "100 read / 100 write per second (test mode lower). Idempotency keys mean retries never double-count.",
              },
              {
                api: "ShipStation",
                model: "Per-minute",
                detail: "40 requests/minute. MurtAPI tracks the X-Rate-Limit-Remaining header and queues accordingly.",
              },
              {
                api: "All others",
                model: "Normalized",
                detail: "MurtAPI normalizes rate limit errors from all APIs into a consistent RATE_LIMITED response with retryAfterMs.",
              },
            ].map(item => (
              <div key={item.api} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-white text-sm font-semibold mb-1">{item.api}</p>
                <p className="text-xs font-mono text-zinc-500 mb-2">{item.model}</p>
                <p className="text-zinc-400 text-sm leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {/* Idempotency */}
          <SectionAnchor id="idempotency">Idempotency</SectionAnchor>
          <p className="text-zinc-400 mb-4 leading-relaxed">
            Pass <code className="text-zinc-300 font-mono text-sm bg-zinc-800 px-1.5 py-0.5 rounded">idempotencyKey</code> in your request body to make any mutation safe to retry.
          </p>
          <div className="space-y-4 mb-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-white text-sm font-semibold mb-2">For outbound mutations (refunds, orders, fulfillments)</p>
              <p className="text-zinc-400 text-sm leading-relaxed mb-3">The same key + same request = the original response replayed. The mutation never fires twice. Stored for 24 hours.</p>
              <CodeBlock lang="json" code={`{
  "api": "shopify-admin",
  "method": "POST",
  "path": "/orders/12345/refunds.json",
  "body": { ... },
  "idempotencyKey": "refund_12345_reason_customer_request"
}`} />
            </div>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <p className="text-white text-sm font-semibold mb-2">For inbound webhooks</p>
              <p className="text-zinc-400 text-sm leading-relaxed mb-3">Pass the webhook event ID as the idempotencyKey. Duplicate deliveries are deduplicated before your agent processes them.</p>
              <CodeBlock lang="json" code={`{
  "api": "shopify-admin",
  "method": "POST",
  "path": "/webhook/handler",
  "body": { ... },
  "idempotencyKey": "shopify_webhook_evt_01HX9KJ2MN"
}`} />
            </div>
          </div>
          <div className="bg-zinc-900/60 border border-amber-900/40 rounded-xl p-5">
            <p className="text-amber-400 text-sm font-semibold mb-2">Mutations that are never safe to retry without an idempotency key</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {["refundCreate", "orderCreate", "draftOrderComplete", "fulfillmentCreate", "POST /v1/charges (Stripe)", "POST /v1/refunds (Stripe)"].map(m => (
                <code key={m} className="text-xs font-mono text-amber-400/80 bg-amber-950/30 border border-amber-900/30 px-2 py-1 rounded">{m}</code>
              ))}
            </div>
          </div>

          {/* MCP Server */}
          <SectionAnchor id="mcp-server">MCP Server</SectionAnchor>
          <p className="text-zinc-400 mb-4 leading-relaxed">
            Add MurtAPI as a native tool in Claude Desktop, Cursor, or any MCP-compatible client.
          </p>
          <CodeBlock lang="json" code={`// ~/Library/Application Support/Claude/claude_desktop_config.json
{
  "mcpServers": {
    "murtapi": {
      "command": "npx",
      "args": ["-y", "@murt/mcp-server"],
      "env": {
        "MURTAPI_KEY": "murtapi_key_your_key_here"
      }
    }
  }
}`} />
          <div className="mt-6 grid sm:grid-cols-2 gap-3">
            {[
              { tool: "proxy_request", desc: "Call any of 16 commerce APIs with full safety middleware" },
              { tool: "audit_credentials", desc: "Check API token health before a session" },
              { tool: "check_mutation_safety", desc: "Verify a retry won't cause double-charges or duplicates" },
              { tool: "get_usage", desc: "7-day API call statistics for your account" },
            ].map(t => (
              <div key={t.tool} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <code className="text-green-400 font-mono text-sm">{t.tool}</code>
                <p className="text-zinc-400 text-sm mt-1">{t.desc}</p>
              </div>
            ))}
          </div>

          {/* OpenAPI */}
          <div className="mt-16 bg-zinc-900/40 border border-zinc-800 rounded-xl p-6">
            <p className="text-white font-semibold mb-2">OpenAPI spec</p>
            <p className="text-zinc-400 text-sm mb-3">Full spec available at <code className="text-zinc-200 font-mono">murtapi.com/openapi.yaml</code> — compatible with any OpenAPI toolchain.</p>
            <div className="flex flex-wrap gap-3">
              <a href="/openapi.yaml" className="text-sm font-mono text-zinc-300 bg-zinc-800 border border-zinc-700 px-3 py-1.5 rounded-lg hover:border-zinc-500 transition-colors">openapi.yaml</a>
              <a href="/postman.json" className="text-sm font-mono text-zinc-300 bg-zinc-800 border border-zinc-700 px-3 py-1.5 rounded-lg hover:border-zinc-500 transition-colors">postman.json</a>
            </div>
          </div>

        </main>
      </div>

      <MotionFooter />
    </div>
  );
}
