export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  content: string;
}

export const posts: BlogPost[] = [
  {
    slug: "shopify-webhook-duplicate-prevention",
    title: "How to Handle Shopify Webhook Duplicates in AI Agents",
    description: "Shopify guarantees at-least-once webhook delivery — meaning your agent will process the same event twice. Here's how to prevent it.",
    date: "2025-03-10",
    content: `
<p>Shopify's webhook system guarantees <strong>at-least-once delivery</strong>. That's not a bug — it's documented behavior. Every Shopify webhook can and will be delivered more than once.</p>

<p>For a human developer reading a dashboard, that's fine. For an AI agent, it's a disaster.</p>

<h2>What happens when an agent processes a duplicate webhook</h2>

<p>Say your agent listens for <code>orders/paid</code>. When it fires, the agent:</p>
<ol>
  <li>Fetches the order details</li>
  <li>Creates a fulfillment</li>
  <li>Sends a confirmation email via Klaviyo</li>
  <li>Updates inventory in ShipBob</li>
</ol>

<p>Shopify delivers the webhook again 30 seconds later (retry on network timeout). The agent has no memory of processing it. It does all four steps again. The customer gets two confirmation emails. Inventory is double-decremented. You have two fulfillment records for one order.</p>

<h2>The naive fix that doesn't work</h2>

<p>Storing processed event IDs in memory doesn't survive agent restarts. Storing them in a database works — but only if you implement it correctly with atomic upserts, proper TTLs, and HMAC validation first.</p>

<h2>What you actually need</h2>

<p>Before your agent touches a webhook, three things need to happen:</p>

<ol>
  <li><strong>HMAC validation</strong> — verify the webhook is actually from Shopify, not spoofed</li>
  <li><strong>Event ID deduplication</strong> — check if you've seen this <code>X-Shopify-Webhook-Id</code> before</li>
  <li><strong>Atomic lock</strong> — mark it as processing before you start, not after you finish</li>
</ol>

<p>If you skip step 3, two parallel agent instances can both see the event as "not processed" and both handle it simultaneously.</p>

<h2>Implementation</h2>

<p>The deduplication check needs to happen at the infrastructure level — before the agent's business logic runs. This is exactly what <a href="https://murtapi.com">MurtAPI</a> does. Every webhook received at <code>/webhook/receive/:api</code> is HMAC validated, deduplicated by event ID, and only forwarded to your agent once — regardless of how many times Shopify sends it.</p>

<p>The agent never sees duplicate events. It never needs to implement deduplication logic itself.</p>

<h2>The key header to check</h2>

<p>Every Shopify webhook includes <code>X-Shopify-Webhook-Id</code> — a unique UUID per event delivery. This is your deduplication key. Store it with a 24-hour TTL. If you see the same ID again, return 200 immediately without processing.</p>

<p>Return 200, not 4xx — Shopify will keep retrying on non-200 responses, making the problem worse.</p>

<h2>Summary</h2>
<ul>
  <li>Shopify webhooks are delivered at least once — plan for duplicates</li>
  <li>HMAC validate before deduplicating</li>
  <li>Use <code>X-Shopify-Webhook-Id</code> as your dedup key</li>
  <li>Return 200 on duplicates (don't trigger retries)</li>
  <li>Handle this at the infrastructure layer, not in agent business logic</li>
</ul>
    `,
  },
  {
    slug: "shopify-graphql-rate-limit-ai-agents",
    title: "Shopify GraphQL Rate Limits: What AI Agents Get Wrong",
    description: "Shopify's GraphQL API uses a cost-based rate limiting system that's fundamentally different from per-second limits. Most AI agents handle it wrong.",
    date: "2025-03-12",
    content: `
<p>Shopify's GraphQL API doesn't rate limit by requests per second. It rate limits by <strong>query cost</strong>. Each field in your GraphQL query has a cost. Your store has a bucket of 1000 cost units that refills at 50 units per second.</p>

<p>Most AI agents don't know this. They implement standard exponential backoff for 429 responses and burn the entire bucket retrying.</p>

<h2>How the cost system works</h2>

<p>A simple query like <code>{ shop { name } }</code> costs 1 unit. A query fetching 250 orders with line items can cost 500+ units. When you exceed your bucket, Shopify returns a 429 with a <code>THROTTLED</code> extension in the GraphQL error.</p>

<p>The response includes:</p>
<pre><code>{
  "extensions": {
    "cost": {
      "requestedQueryCost": 502,
      "actualQueryCost": 502,
      "throttleStatus": {
        "maximumAvailable": 1000,
        "currentlyAvailable": 23,
        "restoreRate": 50
      }
    }
  }
}</code></pre>

<p>This tells you exactly how much budget you have left and how fast it restores. Most agents ignore this entirely.</p>

<h2>What agents do wrong</h2>

<ol>
  <li><strong>Retry immediately on 429</strong> — the bucket is empty, retrying makes it worse</li>
  <li><strong>Use fixed sleep intervals</strong> — should calculate wait time from <code>currentlyAvailable</code> and <code>restoreRate</code></li>
  <li><strong>Don't track budget across calls</strong> — each call should check remaining budget before firing</li>
  <li><strong>Fetch too many fields</strong> — agents often query everything "just in case"</li>
</ol>

<h2>The right approach</h2>

<p>Before each GraphQL call, estimate the query cost. Check your current budget. If insufficient, wait exactly <code>(estimatedCost - currentlyAvailable) / restoreRate</code> seconds before proceeding.</p>

<p>After each call, update your budget tracking from the response extensions. This gives you accurate real-time budget awareness.</p>

<p><a href="https://murtapi.com">MurtAPI</a> implements this automatically — every Shopify GraphQL call through the gateway checks and updates the cost bucket per shop domain. Agents never hit rate limit errors because the gateway queues and waits with precise timing.</p>

<h2>Admin API vs Storefront API</h2>

<p>The Storefront API uses a different rate limit model — it's per-second per IP, not cost-based. Don't confuse the two. Admin API calls from your server use the cost bucket. Storefront API calls use per-second limits.</p>

<h2>Summary</h2>
<ul>
  <li>Shopify GraphQL uses cost-based rate limiting, not per-second</li>
  <li>Read the <code>throttleStatus</code> in every response</li>
  <li>Calculate wait time mathematically, don't guess with sleep()</li>
  <li>Track budget per shop domain across all agent calls</li>
</ul>
    `,
  },
  {
    slug: "ai-agent-double-refund-shopify",
    title: "How AI Agents Create Double Refunds on Shopify (and How to Stop Them)",
    description: "Shopify does not deduplicate refund mutations. If your agent retries a failed refund call, the customer gets refunded twice. Here's the fix.",
    date: "2025-03-15",
    content: `
<p>This is the most expensive AI agent bug in e-commerce. An agent attempts a refund. The request times out. The agent doesn't know if it succeeded. It retries. The customer gets refunded twice.</p>

<p>Shopify does not deduplicate <code>refundCreate</code> mutations. There is no built-in protection. The second refund goes through silently.</p>

<h2>Why this happens to agents specifically</h2>

<p>Human developers rarely hit this because they wait for UI confirmation before retrying. Agents are stateless — they don't retain the knowledge that a previous attempt may have succeeded. A network timeout looks identical to a genuine failure.</p>

<p>The agent's retry logic is correct behavior. The missing piece is idempotency.</p>

<h2>Shopify's partial solution</h2>

<p>Shopify introduced idempotency keys for some mutations in their 2024 API changelog. But coverage is incomplete. <code>refundCreate</code> does not support idempotency keys natively at the GraphQL level.</p>

<h2>The correct fix: external idempotency</h2>

<p>Before executing any refund mutation:</p>

<ol>
  <li>Generate a unique key: <code>refund_{orderId}_{reason}_{amount}</code></li>
  <li>Check your idempotency store — has this key been attempted?</li>
  <li>If yes and it succeeded — return the stored result immediately</li>
  <li>If yes and it's in-flight — wait and poll</li>
  <li>If no — execute the mutation, store the result</li>
</ol>

<p>The idempotency store must be external (database, not agent memory) and must use atomic writes to prevent race conditions between parallel agent instances.</p>

<h2>Mutations that are never safe to retry without idempotency</h2>

<ul>
  <li><code>refundCreate</code> — double refund</li>
  <li><code>orderCreate</code> — duplicate order</li>
  <li><code>draftOrderComplete</code> — double charge</li>
  <li><code>fulfillmentCreate</code> — double shipment notification</li>
  <li><code>customerCreditAccountCreditUpdate</code> — double store credit</li>
</ul>

<p><a href="https://murtapi.com">MurtAPI</a> maintains a registry of every unsafe Shopify mutation and blocks retries without an idempotency key. It also stores mutation results so identical keys return cached responses — the refund never fires twice.</p>

<h2>Summary</h2>
<ul>
  <li>Shopify does not deduplicate refunds — your agent must</li>
  <li>Use external idempotency keys for all mutations</li>
  <li>Store results, don't just track attempts</li>
  <li>Handle this at infrastructure level so agents don't need to implement it per-operation</li>
</ul>
    `,
  },
  {
    slug: "shopify-oauth-token-expiry-ai-agents",
    title: "Shopify OAuth Token Expiry: The Silent Agent Killer",
    description: "Shopify OAuth access tokens don't expire — but they do get revoked. When they do, agents fail silently with 401s and no clear recovery path.",
    date: "2025-03-18",
    content: `
<p>Shopify OAuth access tokens technically don't have an expiration date. But they get revoked constantly — when a merchant uninstalls your app, when they rotate their credentials, when Shopify detects suspicious activity, or when the app's API access scopes change.</p>

<p>When this happens, your agent gets a 401. It has no idea why. Its credential is gone and it has no recovery path.</p>

<h2>The three ways tokens go dead</h2>

<ol>
  <li><strong>Merchant uninstalls</strong> — immediate revocation, no warning</li>
  <li><strong>Scope change</strong> — old token remains but loses access to endpoints requiring new scopes</li>
  <li><strong>Shopify security event</strong> — Shopify revokes tokens proactively, rare but happens</li>
</ol>

<h2>What agents do when they hit a 401</h2>

<p>Most retry logic treats 401 as a transient error and retries. On Shopify, 401 from a revoked token is permanent — retrying with the same dead token 47 times wastes API budget and delays error surfacing.</p>

<p>The correct behavior on 401: stop immediately, alert the operator, do not retry.</p>

<h2>The credential vault pattern</h2>

<p>Agents should never hold API credentials directly. Instead:</p>

<ol>
  <li>Agent requests a token from a credential vault before each session</li>
  <li>Vault returns the current valid token (or fetches a fresh one)</li>
  <li>On 401, agent notifies vault — vault marks credential as expired</li>
  <li>Operator receives alert, refreshes credential in vault</li>
  <li>Next agent session gets the new token automatically</li>
</ol>

<p>This decouples credential lifecycle from agent logic. The agent never needs to know how credentials are obtained or refreshed.</p>

<p><a href="https://murtapi.com">MurtAPI</a> implements this pattern. Credentials are stored in an encrypted vault. Agents request tokens per-session. On 401, the credential is marked expired and the operator gets an email alert (7 days before expiry for proactive refresh).</p>

<h2>Proactive monitoring</h2>

<p>Don't wait for 401s. Monitor credential health proactively:</p>
<ul>
  <li>Test each stored credential daily with a lightweight endpoint (<code>GET /shop.json</code>)</li>
  <li>Alert when a token returns 401 during health check</li>
  <li>For APIs with expiring tokens (not Shopify, but Klaviyo and others), alert 7 days before expiry</li>
</ul>

<h2>Summary</h2>
<ul>
  <li>Shopify tokens don't expire but do get revoked</li>
  <li>401 = stop immediately, don't retry</li>
  <li>Use a credential vault pattern — agents never hold tokens directly</li>
  <li>Monitor credential health proactively, not reactively</li>
</ul>
    `,
  },
  {
    slug: "langchain-shopify-integration-guide",
    title: "Connecting LangChain to Shopify: Authentication, Rate Limits, and Safety",
    description: "A complete guide to building LangChain agents that operate Shopify stores without double-charging customers or hitting rate limits.",
    date: "2025-03-20",
    content: `
<p>LangChain makes it easy to build agents that can call APIs. Shopify makes it easy to manage e-commerce stores. Connecting the two safely is the hard part.</p>

<p>This guide covers the three things that will break your LangChain-Shopify integration and how to handle each one.</p>

<h2>1. Authentication</h2>

<p>Never put Shopify API credentials in your LangChain agent directly. Agent prompts get logged. Memory gets serialized. Credentials leak.</p>

<p>The correct pattern: use a tool that fetches credentials from a secure vault at call time.</p>

<pre><code>from langchain.tools import BaseTool

class ShopifyTool(BaseTool):
    name = "shopify_api"

    def _run(self, query: str) -> str:
        # Fetch token from vault, not from self
        token = credential_vault.get_token("shopify-admin", shop_domain)
        # Make the actual API call
        ...</code></pre>

<p>The agent never sees the token. The vault handles storage, refresh, and expiry alerting.</p>

<h2>2. Rate limiting</h2>

<p>Shopify's GraphQL API uses cost-based rate limiting. A LangChain agent calling Shopify in a ReAct loop can exhaust the entire 1000-unit bucket in seconds if queries are expensive.</p>

<p>Add a rate limit check before every Shopify tool call:</p>

<pre><code>def _run(self, query: str) -> str:
    # Check budget before calling
    if not budget_tracker.has_capacity(estimated_cost):
        wait_seconds = budget_tracker.time_until_capacity(estimated_cost)
        time.sleep(wait_seconds)

    result = call_shopify_api(query)
    budget_tracker.update(result.extensions.cost)
    return result</code></pre>

<h2>3. Idempotency for mutations</h2>

<p>LangChain agents retry on failure. For read operations that's fine. For mutations — refunds, fulfillments, order creation — retrying without idempotency creates duplicates.</p>

<p>Always pass an idempotency key for mutations:</p>

<pre><code>idempotency_key = f"refund_{order_id}_{amount}_{int(time.time() // 3600)}"
# Time-bucketed so retries within the same hour replay,
# but next-hour calls are treated as new</code></pre>

<h2>The easier path: MurtAPI</h2>

<p>All three of these concerns — auth vault, rate limiting, idempotency — are handled by <a href="https://murtapi.com">MurtAPI</a> at the infrastructure layer. Install the Python adapter:</p>

<pre><code>pip install "murtapi[langchain]"

from murtapi.langchain_tools import get_langchain_tools
tools = get_langchain_tools(api_key="murtapi_key_xxx")

agent = initialize_agent(tools, llm, agent="zero-shot-react-description")</code></pre>

<p>Your agent gets Shopify, Stripe, Klaviyo, and 13 more APIs with all safety middleware included.</p>

<h2>Summary</h2>
<ul>
  <li>Never put credentials in LangChain agent scope — use a vault</li>
  <li>Track Shopify GraphQL cost budget across calls</li>
  <li>Pass idempotency keys for all mutations</li>
  <li>Handle these at infrastructure level for reuse across agents</li>
</ul>
    `,
  },
  {
    slug: "stripe-idempotency-keys-ai-agents",
    title: "Stripe Idempotency Keys: Why Your AI Agent Absolutely Needs Them",
    description: "Stripe supports idempotency keys on all POST requests. Without them, agent retries create duplicate charges. Here's how to use them correctly.",
    date: "2025-03-22",
    content: `
<p>Stripe's idempotency key system is one of the best in the industry. They support it on every POST request. Most developers know it exists. Most AI agents don't use it.</p>

<h2>What happens without idempotency keys</h2>

<p>Agent creates a payment intent. Request times out at the network layer. Agent doesn't know if Stripe received it. Agent retries. Stripe creates a second payment intent. Customer is charged twice.</p>

<p>Stripe processes both because from their perspective, they're two different requests.</p>

<h2>How Stripe idempotency keys work</h2>

<p>Pass any unique string in the <code>Idempotency-Key</code> header:</p>

<pre><code>POST /v1/payment_intents
Idempotency-Key: pi_order_12345_attempt_1

{
  "amount": 2000,
  "currency": "usd"
}</code></pre>

<p>If Stripe has seen this key before (within 24 hours), it returns the original response without creating a new payment intent. Safe to retry indefinitely.</p>

<h2>Key generation strategy for agents</h2>

<p>The key must be:</p>
<ul>
  <li><strong>Unique per operation</strong> — not per agent run</li>
  <li><strong>Deterministic</strong> — same inputs always produce same key</li>
  <li><strong>Stable across retries</strong> — same key must be sent on retry</li>
</ul>

<p>Good pattern:</p>
<pre><code>key = f"stripe_{operation}_{order_id}_{idempotency_window}"
# idempotency_window = current hour (unix_time // 3600)
# Retries within the same hour replay safely
# Next-hour calls are treated as new operations</code></pre>

<h2>Which Stripe endpoints need idempotency keys</h2>

<p>All POST endpoints, but especially:</p>
<ul>
  <li><code>POST /v1/payment_intents</code> — charges</li>
  <li><code>POST /v1/refunds</code> — refunds</li>
  <li><code>POST /v1/charges</code> — direct charges</li>
  <li><code>POST /v1/subscriptions</code> — subscription creation</li>
  <li><code>POST /v1/invoices/{id}/pay</code> — payment</li>
</ul>

<h2>Idempotency key scope</h2>

<p>Stripe scopes idempotency keys per API key. Two different Stripe accounts can use the same key string without conflict. But within the same account, keys must be globally unique per operation type.</p>

<p><a href="https://murtapi.com">MurtAPI</a> automatically generates and manages idempotency keys for all Stripe mutations when you pass an <code>idempotencyKey</code> in your proxy request. Agents never need to think about key generation.</p>

<h2>Summary</h2>
<ul>
  <li>Pass <code>Idempotency-Key</code> header on all Stripe POST requests</li>
  <li>Keys are valid for 24 hours</li>
  <li>Make keys deterministic from operation inputs, not random</li>
  <li>Use time-windowed keys so hour-apart retries are distinct operations</li>
</ul>
    `,
  },
  {
    slug: "ai-agent-loop-detection-ecommerce",
    title: "AI Agent Runaway Loops in E-commerce: Detection and Prevention",
    description: "An AI agent in a feedback loop can burn thousands in API credits and create hundreds of duplicate records in minutes. Here's how to detect and stop loops before they cause damage.",
    date: "2025-03-25",
    content: `
<p>A runaway loop is the scariest AI agent failure mode in e-commerce. It's fast, expensive, and hard to detect until the damage is done.</p>

<p>The classic scenario: a webhook fires, triggering an agent action that updates an order, which fires another webhook, which triggers the agent again. Within 60 seconds you have 200 API calls, 50 duplicate records, and a very confused Shopify store.</p>

<h2>How loops form</h2>

<p>Three common triggers:</p>

<ol>
  <li><strong>Webhook feedback loop</strong> — agent action triggers a webhook that triggers the same agent action</li>
  <li><strong>Error retry loop</strong> — agent retries a failing operation indefinitely with no backoff ceiling</li>
  <li><strong>Reasoning loop</strong> — LLM agent keeps calling the same tool because it never gets a satisfying response</li>
</ol>

<h2>Detection approach</h2>

<p>The most reliable detection: count identical operations in a sliding time window. If the same <code>(user, api, operation)</code> tuple fires 10+ times in 60 seconds, something is wrong.</p>

<pre><code>def check_loop(user_id, api, operation):
    key = f"{user_id}:{api}:{operation}"
    count = call_log.increment(key, window=60)  # 60-second sliding window
    if count >= 10:
        raise LoopDetectedError(
            f"{operation} called {count}x in 60s — agent appears to be in a loop"
        )</code></pre>

<p>This check must happen at the infrastructure layer — before the API call reaches the downstream service. Once 200 Shopify mutations have fired, loop detection is too late.</p>

<h2>Prevention: break the feedback chain</h2>

<p>For webhook-triggered loops, the fix is to track which webhooks were triggered by agent actions and filter them out:</p>

<ul>
  <li>Tag all agent-originated API calls with a custom header</li>
  <li>When processing incoming webhooks, check if the triggering action was agent-originated</li>
  <li>If yes, skip processing — it's a feedback echo, not a real user event</li>
</ul>

<h2>Prevention: ceiling on retries</h2>

<p>Every retry loop needs an absolute ceiling — not just exponential backoff. After 5 attempts across all retry strategies, stop and surface an error to the operator. Never retry indefinitely.</p>

<h2>MurtAPI's loop detector</h2>

<p><a href="https://murtapi.com">MurtAPI</a> checks every proxy request against a sliding window counter. At 10 identical operations in 60 seconds, it returns <code>LOOP_DETECTED</code> with a clear message: "halt and re-evaluate." The agent gets a structured error instead of burning through API budget.</p>

<h2>Summary</h2>
<ul>
  <li>Loops form from webhook echoes, infinite retries, and LLM reasoning failures</li>
  <li>Detect at infrastructure layer — count identical operations in a time window</li>
  <li>Break feedback chains by tagging agent-originated calls</li>
  <li>Set absolute retry ceilings, not just exponential backoff</li>
</ul>
    `,
  },
  {
    slug: "crewai-shopify-guide",
    title: "Using CrewAI with Shopify: A Production-Ready Setup Guide",
    description: "How to build CrewAI agents that safely operate Shopify stores — authentication, rate limiting, and preventing the most common failure modes.",
    date: "2025-03-28",
    content: `
<p>CrewAI's multi-agent framework is powerful for e-commerce automation. A store manager agent, a fulfillment agent, and a customer service agent working together can handle complex workflows. But connecting them to Shopify in production requires careful setup.</p>

<h2>The basic CrewAI + Shopify setup</h2>

<pre><code>from crewai import Agent, Task, Crew
from crewai_tools import BaseTool
import httpx

class ShopifyTool(BaseTool):
    name: str = "Shopify API"
    description: str = "Query and update Shopify store data"

    def _run(self, input_str: str) -> str:
        params = json.loads(input_str)
        response = httpx.post(
            f"https://{SHOP_DOMAIN}/admin/api/2025-01/graphql.json",
            headers={"X-Shopify-Access-Token": ACCESS_TOKEN},
            json={"query": params["query"]}
        )
        return response.text</code></pre>

<p>This works in development. In production, it will fail in at least three ways.</p>

<h2>Problem 1: Credentials in agent scope</h2>

<p>The <code>ACCESS_TOKEN</code> is embedded in the tool. When CrewAI serializes agent state for memory, logging, or handoff between agents, the token travels with it. Use a credential vault instead.</p>

<h2>Problem 2: No rate limit awareness</h2>

<p>Three CrewAI agents calling Shopify GraphQL simultaneously will exhaust the cost bucket immediately. Agents have no shared rate limit state, so they don't know the bucket is empty until they hit a 429.</p>

<p>You need a shared rate limit tracker across all agents in the crew.</p>

<h2>Problem 3: Mutations aren't idempotent</h2>

<p>CrewAI agents retry failed tasks. If the fulfillment agent fails mid-task and retries, it may create duplicate fulfillments. Every Shopify mutation needs an idempotency key.</p>

<h2>The production setup</h2>

<pre><code>from murtapi.crewai_tools import get_crewai_tools

# All three problems solved at the infrastructure layer
tools = get_crewai_tools(api_key="murtapi_key_xxx")

store_manager = Agent(
    role="Shopify Store Manager",
    goal="Manage store operations safely",
    tools=tools,
)

fulfillment_agent = Agent(
    role="Fulfillment Coordinator",
    goal="Process orders without duplicates",
    tools=tools,  # Same tools, shared rate limit state
)</code></pre>

<p><a href="https://murtapi.com">MurtAPI</a>'s CrewAI adapter gives all agents in your crew shared rate limit tracking, credential vault access, and automatic idempotency — without any agent-level configuration.</p>

<h2>Multi-shop crews</h2>

<p>If your crew manages multiple Shopify stores, pass <code>shop_domain</code> in each tool call. MurtAPI maintains separate rate limit buckets per shop domain, so a burst of calls to one store doesn't affect another.</p>

<h2>Summary</h2>
<ul>
  <li>Never put Shopify tokens in CrewAI agent scope</li>
  <li>Share rate limit state across all agents in the crew</li>
  <li>Pass idempotency keys for all mutations</li>
  <li>Use MurtAPI's CrewAI adapter for production deployments</li>
</ul>
    `,
  },
  {
    slug: "shopify-mcp-server-claude",
    title: "Shopify MCP Server: Connect Claude to Your Store in 5 Minutes",
    description: "How to set up an MCP server that lets Claude Desktop manage your Shopify store — with built-in safety for mutations and rate limits.",
    date: "2025-04-01",
    content: `
<p>The Model Context Protocol (MCP) lets Claude Desktop connect to external tools and APIs. With the right MCP server, Claude can query your Shopify store, create orders, process refunds, and manage inventory — all from a conversation.</p>

<h2>Setup in 5 minutes</h2>

<p><strong>Step 1:</strong> Get a MurtAPI key at <a href="https://murtapi.com">murtapi.com</a> — free beta, no credit card.</p>

<p><strong>Step 2:</strong> Add to your Claude Desktop config at <code>~/Library/Application Support/Claude/claude_desktop_config.json</code>:</p>

<pre><code>{
  "mcpServers": {
    "murtapi": {
      "command": "npx",
      "args": ["-y", "@murt/mcp-server"],
      "env": {
        "MURTAPI_KEY": "murtapi_key_your_key_here"
      }
    }
  }
}</code></pre>

<p><strong>Step 3:</strong> Add your Shopify credentials via the MurtAPI dashboard at murtapi.com/dashboard.</p>

<p><strong>Step 4:</strong> Restart Claude Desktop. You'll see MurtAPI in the tools panel.</p>

<h2>What Claude can do with it</h2>

<p>Once connected, you can ask Claude:</p>

<ul>
  <li>"Show me the last 10 orders with their fulfillment status"</li>
  <li>"Refund order #1234 for $45 — use idempotency key refund_1234_01"</li>
  <li>"Check the health of all my API credentials"</li>
  <li>"How many API calls did I make today and what was the error rate?"</li>
</ul>

<h2>Safety built in</h2>

<p>Every Shopify call through MurtAPI gets:</p>
<ul>
  <li><strong>Idempotency</strong> — Claude can safely retry mutations without double-charging</li>
  <li><strong>Rate limiting</strong> — GraphQL cost budgeting prevents rate limit errors</li>
  <li><strong>Loop detection</strong> — runaway tool calls are halted automatically</li>
  <li><strong>Auth vault</strong> — your Shopify token never appears in Claude's context</li>
</ul>

<h2>16 APIs, one MCP server</h2>

<p>MurtAPI connects Claude to Shopify Admin, Shopify Storefront, Klaviyo, Stripe, ShipStation, ShipBob, Gorgias, Recharge, Postscript, Attentive, and 6 more. One MCP server. One API key.</p>

<h2>For developers: self-hosted option</h2>

<p>The MCP server source is open at <a href="https://github.com/rjmartin324-beep/murtapi-gateway">github.com/rjmartin324-beep/murtapi-gateway</a>. Deploy your own instance on Railway if you prefer full control.</p>
    `,
  },
  {
    slug: "31-ways-ai-agents-fail-ecommerce",
    title: "31 Ways AI Agents Fail on E-commerce APIs (and How to Fix Them)",
    description: "A complete catalog of AI agent failure modes on Shopify, Stripe, Klaviyo, and other commerce APIs — with fixes for each.",
    date: "2025-04-05",
    content: `
<p>AI agents break e-commerce stores in predictable, documentable ways. After studying real incidents across Shopify, Stripe, Klaviyo, and other commerce APIs, here are 31 failure modes — organized by severity.</p>

<h2>Financial damage (fix immediately)</h2>

<p><strong>#1 — Double refund.</strong> Agent retries a timed-out refund mutation. Shopify processes both. Customer refunded twice. Fix: external idempotency keys on all refund mutations.</p>

<p><strong>#2 — Double charge.</strong> Same pattern with payment creation. Stripe processes both payment intents. Fix: Stripe idempotency keys on all POST /v1/charges calls.</p>

<p><strong>#3 — Double fulfillment.</strong> Webhook fires twice (at-least-once delivery). Agent creates two fulfillment records. Customer gets two shipment notifications. Fix: webhook deduplication by event ID.</p>

<p><strong>#4 — Duplicate store credit.</strong> Shopify community has documented this — Flow running twice creates double store credit. Fix: mutation safety registry blocking unsafe retries.</p>

<p><strong>#5 — Discount applied twice.</strong> Agent applies a discount code to an order, gets a timeout, retries. Order now has two discount line items. Fix: discount conflict detection before retry.</p>

<h2>Data corruption</h2>

<p><strong>#6 — Inventory double-decrement.</strong> Agent adjusts inventory on webhook, webhook fires again, agent adjusts again. Fix: <code>inventoryAdjustQuantities</code> requires idempotency key (Shopify 2024 changelog).</p>

<p><strong>#7 — Ghost draft orders.</strong> Agent creates a draft order and gets interrupted. Draft sits open indefinitely. Merchant's dashboard fills with ghost orders. Fix: draft order TTL with auto-cancellation.</p>

<p><strong>#8 — Orphaned fulfillments.</strong> Fulfillment created but never linked to shipment tracking. Fix: atomic fulfillment creation with tracking validation.</p>

<h2>Auth failures</h2>

<p><strong>#9 — Silent token expiry.</strong> OAuth token revoked when merchant changes permissions. Agent gets 401, retries 47 times with the same dead token. Fix: credential vault with health monitoring.</p>

<p><strong>#10 — Scope mismatch.</strong> Token valid but missing required scope for new operation. Fix: scope validation before operation, not after 403.</p>

<p><strong>#11 — Multi-location auth confusion.</strong> Token scoped to wrong Shopify location for inventory operations. Fix: explicit location ID validation.</p>

<h2>Rate limit failures</h2>

<p><strong>#12 — GraphQL cost exhaustion.</strong> Agent fires expensive query, exhausts 1000-unit bucket, retries immediately. Fix: cost-based rate limiting with mathematical wait calculation.</p>

<p><strong>#13 — Klaviyo per-second limit.</strong> Agent bursts profile updates, hits 10/second limit, exponential backoff makes it worse. Fix: per-second token bucket with queue.</p>

<p><strong>#14 — ShipStation 40-calls-per-minute.</strong> Agent polls shipment status every second. Exhausted in 40 seconds. Fix: webhook-driven updates instead of polling.</p>

<h2>Webhook failures</h2>

<p><strong>#15 — Webhook loop.</strong> Agent action triggers Shopify webhook that triggers agent action. Infinite loop. Fix: tag agent-originated calls, filter echo webhooks.</p>

<p><strong>#16 — HMAC not validated.</strong> Agent processes spoofed webhook from bad actor. Processes fraudulent refund. Fix: always validate X-Shopify-Hmac-Sha256 before processing.</p>

<p><strong>#17 — ShipStation thin webhook.</strong> ShipStation webhooks contain only a resource_url, not the actual data. Agent acts on incomplete data. Fix: auto-fetch resource_url on receipt.</p>

<h2>The infrastructure fix</h2>

<p>All 31 failure modes have a common theme: they're infrastructure problems, not agent logic problems. The agent shouldn't need to know about Shopify's idempotency coverage gaps, webhook delivery guarantees, or GraphQL cost model.</p>

<p><a href="https://murtapi.com">MurtAPI</a> fixes all of these at the gateway layer. Agents make standard API calls. The gateway handles idempotency, auth, rate limiting, webhook dedup, and error normalization.</p>

<p>Free beta at murtapi.com. Full OpenAPI spec at murtapi.com/openapi.yaml.</p>
    `,
  },
  {
    slug: "crewai-shopify-rate-limiting",
    title: "How to Connect CrewAI Agents to Shopify Without Getting Rate Limited",
    description: "CrewAI's multi-agent architecture creates burst API patterns that exhaust Shopify's GraphQL cost budget in seconds. Here's how to prevent it.",
    date: "2025-04-08",
    content: `
<p>CrewAI lets you run multiple specialized agents in parallel — a researcher, an order manager, an inventory agent, all firing at once. That's powerful. It's also exactly how you exhaust Shopify's GraphQL cost budget in under 10 seconds.</p>

<h2>Why CrewAI creates burst patterns</h2>

<p>A typical CrewAI workflow kicks off several agents simultaneously. Each agent fetches context independently: the order agent pulls recent orders, the inventory agent checks stock levels, the customer agent fetches profile data. All three hit Shopify's GraphQL API at the same moment.</p>

<p>Shopify's GraphQL rate limiter uses a <strong>cost bucket</strong> model: 1000 cost units per store, refilling at 50 units per second. A single orders query with 10 line items and variants costs ~250 units. Three agents making similar queries simultaneously costs 750+ units — nearly the entire bucket. If they retry on timeout, the bucket is empty and all three get throttled.</p>

<h2>The retry cascade</h2>

<p>Here's the failure pattern CrewAI teams hit most often:</p>
<ol>
  <li>Agent 1, 2, and 3 all fire GraphQL queries at task start</li>
  <li>Combined cost exceeds available budget — agents 2 and 3 get 429s</li>
  <li>CrewAI's default retry logic retries immediately (or with short backoff)</li>
  <li>Agent 1 is still holding most of the budget refill</li>
  <li>Agents 2 and 3 retry into a still-empty bucket</li>
  <li>All three agents are now blocked, task stalls, LLM context window burns</li>
</ol>

<h2>What the correct wait time actually is</h2>

<p>Shopify tells you exactly how long to wait — but only if you read the response headers. The <code>X-GraphQL-Cost-Include-Fields</code> and <code>extensions.cost</code> fields in GraphQL responses give you the actual cost and current bucket state.</p>

<p>The mathematical wait: <code>(queryActualCost - currentlyAvailable) / 50</code> seconds. If you spent 300 units and only 100 were available, you need to wait <code>(300 - 100) / 50 = 4</code> seconds. Most agents ignore this and use fixed backoff, which is either too short (hit the wall again) or too long (waste execution time).</p>

<h2>Serializing agent calls</h2>

<p>For CrewAI specifically, the cleanest fix is to route all Shopify calls through a shared rate-limit-aware proxy rather than having each agent manage rate limiting independently. Agents don't share state — they can't coordinate their API usage without external infrastructure.</p>

<p>The proxy maintains a shared cost bucket state and queues requests mathematically. Agent 2's request doesn't go out until the bucket has enough capacity. The agents never know this is happening — they just get responses slightly later.</p>

<h2>The tool definition fix</h2>

<p>If you're defining CrewAI tools that call Shopify directly, add cost awareness at the tool level:</p>

<pre><code>@tool("shopify_graphql")
def shopify_query(query: str, variables: dict = None) -> dict:
    """Execute a Shopify GraphQL query with automatic rate limit handling."""
    # Route through MurtAPI instead of calling Shopify directly
    response = requests.post(
        "https://gateway.murtapi.com/proxy",
        headers={
            "Authorization": f"Bearer {MURTAPI_KEY}",
            "X-Shop-Domain": SHOP_DOMAIN
        },
        json={
            "api": "shopify_admin",
            "method": "POST",
            "path": "/graphql.json",
            "body": {"query": query, "variables": variables or {}}
        }
    )
    return response.json()</code></pre>

<p>With this pattern, rate limiting happens at the gateway. Your CrewAI tools stay simple. Multiple agents can call Shopify simultaneously — the gateway serializes and queues the actual HTTP calls.</p>

<h2>Summary</h2>
<ul>
  <li>CrewAI's parallel execution pattern naturally creates API bursts</li>
  <li>Shopify's cost-based rate limiter penalizes bursts harder than sequential calls</li>
  <li>Calculate wait time mathematically from response headers, not fixed backoff</li>
  <li>Route all Shopify calls through a shared proxy so agents coordinate without shared state</li>
  <li>MurtAPI handles this automatically — agents make normal calls, gateway manages cost budgeting</li>
</ul>
    `,
  },
  {
    slug: "webhook-idempotency-101",
    title: "Webhook Idempotency 101: Why Your AI Agent Needs It and How to Implement It",
    description: "Every webhook platform guarantees at-least-once delivery. Without idempotency, your AI agent will process the same event multiple times — with real consequences.",
    date: "2025-04-10",
    content: `
<p>Every webhook platform that matters — Shopify, Stripe, Recharge, Klaviyo — guarantees <strong>at-least-once delivery</strong>. Not exactly-once. At least once. That means every webhook your AI agent receives might arrive again.</p>

<p>For a human-operated webhook endpoint that just logs data, duplicates are usually harmless. For an AI agent that executes business logic, duplicates cause double refunds, double fulfillments, and double inventory adjustments.</p>

<h2>What "at-least-once" means in practice</h2>

<p>When Shopify sends a webhook and doesn't get a 2xx response within a few seconds, it retries. It retries up to 19 times over 48 hours. If your endpoint was slow — not down, just slow — Shopify might not wait for the response. You get the event twice.</p>

<p>Network partitions, load balancer timeouts, and cold starts on serverless deployments all trigger this. It's not rare. In production with real traffic, you will receive duplicate webhooks.</p>

<h2>The two-layer idempotency problem</h2>

<p>Webhook idempotency has two distinct problems that get conflated:</p>

<p><strong>Inbound deduplication</strong> — preventing your agent from processing the same webhook event twice. This is about the event delivery layer.</p>

<p><strong>Outbound mutation safety</strong> — ensuring that if your agent retries an API call (because it got a timeout), the downstream API doesn't execute the operation twice. This is about the API call layer.</p>

<p>You need both. Solving only inbound deduplication still leaves you exposed to double-execution if your agent itself crashes mid-processing and replays. Solving only outbound mutation safety still exposes you to the webhook being processed twice with different internal state.</p>

<h2>Implementing inbound deduplication</h2>

<p>Every Shopify webhook includes <code>X-Shopify-Webhook-Id</code> — a UUID that's unique per delivery attempt. Store this ID with a TTL of 24+ hours. Before processing any webhook, check if you've seen this ID.</p>

<p>The implementation must be <strong>atomic</strong>. A non-atomic check-then-set allows two parallel agent instances to both see the event as "not processed" and both start processing:</p>

<pre><code>-- Wrong: check then set (race condition)
SELECT id FROM processed_webhooks WHERE id = $1;
-- another process reads here, sees nothing, starts processing
INSERT INTO processed_webhooks (id) VALUES ($1);

-- Right: atomic upsert
INSERT INTO processed_webhooks (id, processed_at)
VALUES ($1, NOW())
ON CONFLICT (id) DO NOTHING
RETURNING id;
-- only the process that gets a row back should continue</code></pre>

<p>Return 200 immediately on duplicates. Never return 4xx on a duplicate — that triggers more retries from the sender, making the problem worse.</p>

<h2>Implementing outbound mutation safety</h2>

<p>For the agent's outbound API calls, idempotency keys work differently per platform:</p>

<p><strong>Shopify</strong>: Pass <code>idempotencyKey</code> in GraphQL mutation variables. Supported on order creation, fulfillments, and refunds. Not supported on all mutations — check the changelog.</p>

<p><strong>Stripe</strong>: Pass <code>Idempotency-Key</code> header on all POST requests. Store your key and reuse it for retries. Keys expire after 24 hours.</p>

<p><strong>Recharge</strong>: Doesn't have first-class idempotency key support — use GET-before-POST pattern to check if the resource already exists before creating it.</p>

<h2>What happens when you get it wrong</h2>

<p>Real incident: an agent listening for <code>orders/paid</code> created a fulfillment and emailed the customer. Shopify retried the webhook (the agent's response was slow due to LLM call). The agent created a second fulfillment. ShipStation shipped the order twice. The second shipment had to be intercepted at the carrier. Support cost: ~3 hours. Shipping cost: $12. Trust cost: immeasurable.</p>

<h2>The infrastructure approach</h2>

<p>Implementing idempotency correctly in every agent is error-prone. The cleaner pattern is to handle it at the infrastructure layer — before the webhook reaches your agent.</p>

<p><a href="https://murtapi.com">MurtAPI's</a> webhook relay does exactly this. Every webhook received at <code>/webhook/{api}</code> is HMAC validated, deduplicated by event ID with atomic Redis locking, and forwarded to your agent exactly once. Your agent receives a clean event stream with no duplicates. It never needs to implement deduplication logic itself.</p>

<h2>Summary</h2>
<ul>
  <li>At-least-once delivery is not a bug — plan for duplicates in production</li>
  <li>Inbound deduplication and outbound mutation safety are separate problems — solve both</li>
  <li>Use atomic upserts for dedup checks — non-atomic check-then-set has a race condition</li>
  <li>Return 200 on duplicates, never 4xx</li>
  <li>Handle idempotency at the infrastructure layer to keep agent logic clean</li>
</ul>
    `,
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return posts.find(p => p.slug === slug);
}

export function getAllSlugs(): string[] {
  return posts.map(p => p.slug);
}
