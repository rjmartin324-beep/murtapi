# Twitter Threads — Bad Days #1-10

Ten standalone threads, one per bad day. Each thread: 6-8 tweets, punchy, technical but accessible.
Tweet length limit: 280 characters. Hook tweet must stand alone.

---

## Thread 1: The Rate Limit Wall (Bad Day #1)

**Tweet 1 (hook):**
AI agents hit Shopify's GraphQL rate limit constantly. Here's why — and why the fix most developers use makes it worse. 🧵

**Tweet 2:**
Shopify's GraphQL API doesn't limit by requests/second. It limits by *query cost*. Each field has a cost. Your store has 1,000 cost units that refill at 50/sec.

One orders query with variants can cost 500+ units. Three agents running simultaneously = empty bucket.

**Tweet 3:**
When you hit the limit, Shopify returns a THROTTLED error. The response includes exactly how long to wait:

(requestedCost - currentlyAvailable) / 50 seconds

Most agents ignore this and use fixed sleep(2000). That's either too short or too long.

**Tweet 4:**
The most common mistake: retrying immediately after a 429.

The bucket is empty. Retrying immediately fills it with failed requests. You're burning rate limit budget on requests that can't succeed until the bucket refills.

**Tweet 5:**
The correct pattern:
1. Read extensions.cost.throttleStatus on every response
2. Track available budget per shop domain (not globally)
3. Before each call, check estimated cost vs available
4. Wait exactly (estimatedCost - available) / 50 seconds when needed

**Tweet 6:**
The "estimated cost" part is hard. You can request a cost estimate from Shopify before executing:

Add `?cost_include_fields=true` and fetch the query plan first. Or just track actual costs from past calls and use those as estimates.

**Tweet 7:**
Real scenario that kills agents: three agents hit the same store simultaneously (background jobs, user sessions, webhook handlers).

They share ONE cost bucket. None of them know what the others are spending. All three get throttled. All three retry. The bucket never recovers.

**Tweet 8:**
The fix: route all Shopify calls through a shared rate limit proxy that tracks the cost bucket per shop domain.

One source of truth for remaining budget. Agents queue instead of competing. No THROTTLED errors.

That's what MurtAPI does automatically. Free beta: murtapi.com

---

## Thread 2: Silent Token Decay (Bad Day #5)

**Tweet 1 (hook):**
Your AI agent's Shopify OAuth token just stopped working. Your agent doesn't know. It's been failing silently for 6 days. Here's how this happens and how to stop it. 🧵

**Tweet 2:**
Shopify OAuth tokens don't have expiration dates. But they get *revoked* constantly.

When happens:
- Merchant uninstalls your app
- API scopes change
- Shopify security event

Result: 401. No warning. No notification.

**Tweet 3:**
The problem for agents: a 401 is ambiguous.

Is Shopify down? Is the token bad? Did a network error cause a false 401?

Most retry logic treats 401 as transient and retries. On a revoked token, that's 47 failed requests burning your API budget before anyone notices.

**Tweet 4:**
The right behavior on a Shopify 401:

1. Stop immediately. DO NOT retry.
2. Mark the credential as expired in your auth system.
3. Alert the operator — this requires human action.
4. Surface "authentication lost" to any monitoring.

Not "retry 5 times and then fail."

**Tweet 5:**
Better than reacting to 401s: proactively monitor credentials.

Every night at 2am:
- Test each stored Shopify token with GET /shop.json
- Alert if anything returns 401
- Fix during business hours, not during a live incident

**Tweet 6:**
The credential vault pattern:

Agents never hold tokens directly. They request a token from a central vault at session start. The vault monitors health, handles expiry, and alerts when something breaks.

Agent doesn't care about credential lifecycle. Vault does.

**Tweet 7:**
This also prevents PII leakage. If your agent's prompt gets logged (they do), and the prompt contains the Shopify API key... that key is now in your LLM provider's logs.

Credential vault: token never touches the agent. No leakage possible.

**Tweet 8:**
MurtAPI's auth vault stores every API key encrypted. Agents use one MurtAPI key — they never see the real tokens.

On 401, credential is marked expired and operator gets an email. Next session gets the refreshed token automatically.

Free beta at murtapi.com

---

## Thread 3: Duplicate Side-Effect Storm (Bad Day #6 — Double Refund)

**Tweet 1 (hook):**
A customer contacted support about a double refund. They got their money back twice. The AI agent refunded them twice. Here's exactly how this happens and the one fix that prevents it. 🧵

**Tweet 2:**
The scenario:

Agent processes a return. Calls Shopify's refundCreate. Request times out. Agent gets no response — can't tell if it worked or not.

Agent retries. Shopify processes a second refund.

Customer gets refunded twice. Agent had no idea.

**Tweet 3:**
This isn't a Shopify bug. Shopify's API doesn't deduplicate refundCreate mutations. If you call it twice, two refunds are issued. That's documented behavior.

The safety layer has to be yours.

**Tweet 4:**
The fix: idempotency keys.

Before calling refundCreate, generate a key:
`refund_${orderId}_${reason}_${Date.now().toString().slice(0,-3)}`

Send this key with the request. If Shopify has seen this key, it returns the original result without processing again.

**Tweet 5:**
The key detail: generate the key ONCE before the first attempt. Reuse the same key on retries.

If you generate a new key on each retry, you've defeated the purpose entirely.

**Tweet 6:**
Mutations that will bite you without idempotency keys:
- refundCreate (double refund)
- orderCreate (duplicate order)
- fulfillmentCreate (double shipment)
- draftOrderComplete (double charge)

These are the catastrophic ones. Fix them first.

**Tweet 7:**
The broader principle: before retrying ANY mutation, classify the error.

429 → retry (rate limited)
500/503/timeout → retry WITH idempotency key
400/422 → do not retry (fix the payload)
401 → do not retry (fix credentials)

Timeouts are ambiguous — the operation may have succeeded.

**Tweet 8:**
MurtAPI maintains a registry of every unsafe Shopify mutation. Unsafe retries are blocked. Idempotency keys are generated and tracked automatically.

Your agent never creates a double refund. Free beta: murtapi.com

---

## Thread 4: Infinite Loop Credit Burn (Bad Day #7)

**Tweet 1 (hook):**
An AI agent spent $400 on LLM API calls overnight. It was stuck in a loop. Here's the failure pattern and how to detect loops before they run. 🧵

**Tweet 2:**
The classic webhook loop:

Klaviyo fires → agent updates Shopify tag → Shopify fires customer/update webhook → agent syncs to Klaviyo → Klaviyo fires again

One customer update. Infinite loop. 2,000 API calls in 40 minutes.

**Tweet 3:**
Why agents can't detect this themselves:

Each individual action looks correct. The agent updating the Shopify tag is the right thing to do. The webhook sync is the right thing to do.

The loop only becomes visible when you look at the *pattern*, not the individual action.

**Tweet 4:**
Detection: sliding window counters.

If the same (agent, api, operation) fires 10+ times in 60 seconds — something is wrong. Flag it. Stop it. Alert a human.

This has to happen at the infrastructure layer, before the agent's code runs.

**Tweet 5:**
Prevention: tag agent-originated calls.

Add a custom header or attribute to every API call your agent makes. When an incoming webhook is triggered by an agent action, filter it out.

Agent echo ≠ real user event. Don't process echoes.

**Tweet 6:**
Set an absolute retry ceiling. Not just exponential backoff — an absolute maximum.

After 5 attempts, stop. Don't retry. Surface an error to the operator.

Exponential backoff without a ceiling means the loop just runs slower.

**Tweet 7:**
Emergency kill switch: every agent integration needs one.

A Redis flag or feature flag that stops all outbound calls immediately. When a loop is detected, flip the switch. Fix the root cause. Re-enable.

Build this before you ship, not after the incident.

**Tweet 8:**
MurtAPI detects loops automatically. 10 identical calls in 60 seconds returns LOOP_DETECTED. Agent gets a structured error. The loop stops.

Free beta at murtapi.com — 31 bad days documented, every feature fixes a real one.

---

## Thread 5: Zombie Draft Orders (Bad Day #27)

**Tweet 1 (hook):**
One of my favorite Shopify agent failure modes: 10,000 draft orders slowly making the admin unusable. No one noticed for 4 months. Here's how it happens. 🧵

**Tweet 2:**
Draft orders were designed for humans — salespeople manually creating B2B orders, generating invoices.

AI agents create them programmatically for quote flows, cart previews, reservation holds. At machine speed.

Humans clean up 2-3 a day. Agents create 50-200.

**Tweet 3:**
Three months in: 8,000 open draft orders. Results:
- Admin searches are slow
- Some products look "out of stock" (draft order inventory holds)
- Merchant's team is confused by thousands of open orders with no customers
- API queries on orders take longer (more records to scan)

**Tweet 4:**
The fix is embarrassingly simple: TTL.

Every agent-created draft order should expire automatically.

Set `reserveInventoryUntil` to 24 hours out. Schedule a cleanup job. Done.

The draft order cleans itself up if the customer never completes it.

**Tweet 5:**
Tag all agent-created drafts:
- `agent-created` — distinguishes from human-created
- `expires:{ISO_DATE}` — explicit expiry timestamp
- `purpose:{use_case}` — quote, abandoned-cart, reservation, etc.

Now you can filter, audit, and bulk-clean without touching legitimate drafts.

**Tweet 6:**
Cleanup job pattern:

At creation time, queue a cleanup job to fire in 24+ hours. When it fires, fetch the draft, check if still open. If open, delete.

If it was completed, Shopify status shows "completed" and you skip deletion.

**Tweet 7:**
If you already have thousands of orphaned drafts: run a one-time batch cleanup.

Query: `status:open tag:agent-created created_at:<7_days_ago`
Delete in batches of 50 with 100ms sleeps between (rate limit headroom).

Takes ~20 minutes to clean up 10k drafts.

**Tweet 8:**
MurtAPI automatically tags agent-created drafts and schedules TTL cleanup. Configurable per use case: quote drafts expire in 48h, abandoned cart drafts expire in 6h.

Free beta at murtapi.com

---

## Thread 6: The PII Bleed (Bad Day #12)

**Tweet 1 (hook):**
Every time your AI agent helps a customer, it's probably sending their name, email, address, and order history to an AI provider. Without a DPA in place, that's a GDPR violation. Thread. 🧵

**Tweet 2:**
The setup: agent fetches a Shopify order to answer a customer question. The context block it sends to the LLM looks like:

"Customer: Jane Smith, email: jane@gmail.com, shipping: 423 Maple St, Portland OR..."

The LLM needs almost none of this.

**Tweet 3:**
Why this matters legally:

GDPR Article 28: you need a Data Processing Agreement with any third party processing EU customer data on your behalf.

CCPA has similar requirements for California residents.

OpenAI, Anthropic, Google — did you sign DPAs with all of them?

**Tweet 4:**
What the agent actually needs vs what it sends:

Needs: order status, fulfillment state, product description
Doesn't need: customer name, email, full address, payment method details

Strip the PII before the LLM call. Use opaque IDs for reference.

**Tweet 5:**
The masking approach:

Before calling the LLM, transform:
- Full name → first name only (or "Customer")
- Email → [MASKED]
- Full address → city + state only
- Payment method → "card on file"

Agent can still help. LLM never sees the sensitive fields.

**Tweet 6:**
The memory problem is worse than the inference problem.

If your agent stores conversation history or uses a vector store for memory, PII from session 1 can surface in session 2 for a different customer.

Mask before storing. Not just before inference.

**Tweet 7:**
Quick audit: grep your agent code for `.email`, `.phone`, `.address`, `.payment`.

Find every place those fields are included in a prompt string. Add masking before each one.

This is 2-3 hours of work. The compliance liability is years.

**Tweet 8:**
MurtAPI masks configurable PII fields before API responses reach your agent. Define which fields to mask per API — the rest flows through. Your LLM never sees the sensitive data.

Free beta: murtapi.com

---

## Thread 7: The Dead Retry (Bad Day #13)

**Tweet 1 (hook):**
Agent got a 500. Retried 5 times. The operation wasn't idempotent. Five orders were created. Here's the exact mistake and the exact fix. 🧵

**Tweet 2:**
The mutation that created the problem:

orderCreate — not idempotent. Each call creates a new order. The first call worked. The agent just didn't know because the response was lost.

4 retries × 1 order = 5 orders, 5 charges, 1 very confused customer.

**Tweet 3:**
HTTP 500 from Shopify is genuinely ambiguous. It could mean:
- Server error before processing started (safe to retry)
- Timeout after processing completed (dangerous to retry)

Network timeout is the worst: the operation succeeded, the network died, the agent thinks it failed.

**Tweet 4:**
Retry classification:

429: retry (rate limited, operation didn't run)
500/503: retry WITH idempotency key
408/timeout: retry WITH idempotency key (operation state unknown)
400: do not retry (fix the payload)
401: do not retry (fix auth)
422: do not retry (business rule violation)

**Tweet 5:**
The idempotency key rule:

Generate ONCE before the first attempt.
Reuse the SAME key on all retries.
Make it deterministic: `order_${cartId}_${sessionId}`

If you generate a new key on retry, you've defeated the entire purpose.

**Tweet 6:**
The mutations you must protect:

refundCreate → double refund
orderCreate → duplicate order
fulfillmentCreate → double shipment
draftOrderComplete → double charge
customerCreditAccountCreditUpdate → double store credit

These are the expensive ones. Fix first.

**Tweet 7:**
Idempotency keys expire. Shopify keys last 24h. Stripe keys last 24h.

Key generation pattern: `${operation}_${resourceId}_${Math.floor(Date.now() / 3600000)}`

Hour-bucketed: retries within the same hour replay safely. Next-hour calls are new operations.

**Tweet 8:**
MurtAPI's mutation safety registry classifies every API mutation. Unsafe retries are blocked automatically. Idempotency keys are managed by the gateway.

Your agent can retry safely. Free beta: murtapi.com

---

## Thread 8: The Schema Drift (Bad Day #14)

**Tweet 1 (hook):**
Shopify renamed a field. Your agent kept reading the old name. Got null. Made decisions on null for 3 weeks before anyone noticed. This is "schema drift" and it's a silent killer. 🧵

**Tweet 2:**
Shopify uses quarterly API versions: 2024-01, 2024-04, 2024-07, etc. Fields get deprecated and renamed between versions.

GraphQL doesn't error on missing fields. It returns null.

Your TypeScript types might say non-null. The runtime disagrees.

**Tweet 3:**
Real fields that have changed:
- Fulfillment.trackingCompany → nested under trackingInfo.company
- Order.customer is nullable on guest checkouts (was less obvious before)
- LineItem.variant can be null for deleted catalog items

There will be more.

**Tweet 4:**
The danger: null propagates silently.

`fulfillment.trackingNumbers[0].toUpperCase()` — crashes at runtime, but only when there's actually tracking data. Tested in dev? Probably fine. In production with edge cases? Crash.

**Tweet 5:**
Always validate critical fields before acting:

```
const price = order.totalPriceSet?.shopMoney?.amount;
if (!price) throw new Error("Order missing price data — possible schema drift");
```

A thrown error that surfaces in your observability is infinitely better than null propagating through fulfillment logic.

**Tweet 6:**
Pin API versions explicitly.
`https://{shop}.myshopify.com/admin/api/2025-01/graphql.json`

Don't let SDK updates implicitly bump your version. Treat API version upgrades as deployments: test in staging first, review breaking changes changelog, deploy intentionally.

**Tweet 7:**
Before any version upgrade:
1. Read Shopify's "Breaking changes" section in the version notes
2. Test your integration against the new version in staging
3. Look for null where you expected values — schema drift shows up as null spikes

**Tweet 8:**
MurtAPI normalizes field names across API versions. When Shopify renames a field between versions, the gateway maps both names to a consistent schema. Schema drift warnings surface in response metadata — not as silent nulls.

Free beta: murtapi.com

---

## Thread 9: The Timezone Trap (Bad Day #18)

**Tweet 1 (hook):**
The agent scheduled a Klaviyo campaign for "9am Tuesday." It sent at 2am. Here's the exact reason this happens and how to never get caught by timezone bugs again. 🧵

**Tweet 2:**
The problem in one line:

Agent builds timestamp "2025-04-15T09:00:00" (naive — no timezone info). Passes to Klaviyo. Klaviyo treats it as UTC. US East Coast customers get the email at 4am local time.

**Tweet 3:**
"9am" means nothing without timezone context. It means something different in:
- The store's timezone (correct baseline)
- The server's timezone (often UTC — wrong)
- The customer's timezone (different per customer)

The store's IANA timezone is the baseline. Fetch it first.

**Tweet 4:**
Get store timezone from Shopify:

query GetStoreTimezone {
  shop {
    ianaTimezone  # "America/New_York"
  }
}

Cache this. It rarely changes.

**Tweet 5:**
Convert to UTC before API calls:

```
const sendAt = DateTime.fromISO("2025-04-15T09:00:00", 
  { zone: "America/New_York" }
).toUTC().toISO();
// → "2025-04-15T14:00:00.000Z"
```

Always work in UTC internally. Convert at display time only.

**Tweet 6:**
DST will catch you on recurring schedules.

"Every Tuesday at 9am" — when DST changes, UTC-5 becomes UTC-4. Your cron job in UTC doesn't know. It sends an hour off for the rest of the year.

Use DST-aware libraries (Luxon, date-fns-tz) for recurring schedules.

**Tweet 7:**
For LLM-based agents: inject timezone context into your system prompt.

"Store timezone: America/New_York (currently EDT, UTC-4). When user says '9am', interpret as 9am Eastern. Output scheduled_at as UTC ISO 8601."

Without this, the LLM makes a guess.

**Tweet 8:**
MurtAPI injects the store's IANA timezone into every request context. Agents don't need to fetch it separately. Scheduling calls are automatically validated for explicit timezone information before the API call executes.

Free beta: murtapi.com

---

## Thread 10: The Unvalidated Webhook (Bad Day #11)

**Tweet 1 (hook):**
Your webhook endpoint is public. Anyone can POST to it. Without HMAC validation, anyone can trigger your AI agent to issue refunds, cancel orders, or update customer data. Here's the 4-line fix. 🧵

**Tweet 2:**
Every Shopify webhook includes a signature header: X-Shopify-Hmac-Sha256.

It's a base64-encoded HMAC-SHA256 hash of the raw request body, signed with your webhook secret.

If the signature doesn't match, the webhook didn't come from Shopify.

**Tweet 3:**
The attack is trivial:

curl -X POST https://your-agent.com/webhook/orders/refunded \
  -H "Content-Type: application/json" \
  -d '{"order_id": "1234", "amount": "500.00"}'

No Shopify required. Just a curl command. If you don't validate HMAC, this works.

**Tweet 4:**
The validation code (TypeScript):

```
const digest = crypto
  .createHmac("sha256", SHOPIFY_SECRET)
  .update(rawBody)  // raw bytes, not parsed JSON
  .digest("base64");

if (!crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(hmacHeader))) {
  return res.status(401).send("Invalid signature");
}
```

4 lines. Use timingSafeEqual to prevent timing attacks.

**Tweet 5:**
Critical detail: validate the RAW body, not the parsed JSON.

If Express parses the JSON before you validate, the byte representation changes. The hash won't match even on legitimate webhooks.

Use `express.raw({ type: "*/*" })` for webhook endpoints.

**Tweet 6:**
What to do with invalid signatures:

Return 401. Log the attempt. Do not process the payload. Do not return 200.

(Don't return 2xx on invalid signatures — that would tell the attacker their request was processed.)

**Tweet 7:**
This is not optional for production. It's not a nice-to-have. Any webhook endpoint that executes money-moving operations without HMAC validation is a public API for fraud.

The fix is 4 lines. Do it now.

**Tweet 8:**
MurtAPI validates HMAC on every inbound webhook before forwarding to your agent. Invalid signatures are rejected at the gateway. Your agent only sees webhooks that actually came from Shopify.

Free beta: murtapi.com
