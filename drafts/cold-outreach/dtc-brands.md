# Cold Outreach — DTC Brands Running AI Agents

Target: CTO/Head of Tech, VP Engineering, or "Head of Automation" at DTC Shopify brands
Find them: LinkedIn (search "AI" + "Shopify" + CTO/VP Eng), AngelList, Klaviyo Partner ecosystem

---

## Email 1: Business impact (double refund risk)

**Subject:** Are you catching double refunds from your agents?

Hey [Name],

If you're running AI agents on your Shopify store, one failure mode worth knowing about: double refunds from non-idempotent mutations.

When an agent's refund call times out, it can't tell if the refund went through. If it retries, and the original succeeded, the customer gets refunded twice. Shopify doesn't deduplicate refundCreate mutations.

We've seen this happen at $3–5K/month in accidental duplicate refunds for stores with high agent-to-human ratios.

MurtAPI handles idempotency at the gateway level — agents can retry safely without creating duplicate financial operations.

Free beta at murtapi.com. Worth 10 minutes to see if you're exposed.

— Ryan

---

## Email 2: Operational angle (monitoring)

**Subject:** How much visibility do you have into your agent's API calls?

Hey [Name],

Quick question: do you have per-agent, per-API visibility into what your automation is spending in API credits?

Most teams don't — they see a total Shopify API usage number but can't attribute it to specific agent actions. When something spikes (rate limit hit, loop starts, sudden 10x increase in calls), there's no audit trail.

MurtAPI logs every API call per agent with full request/response metadata. You can see exactly which agent action caused what API cost, when it happened, and whether it succeeded.

Free beta with full usage dashboard. murtapi.com

— Ryan

---

## Email 3: Compliance angle (PII + TCPA)

**Subject:** Is your agent sending customer PII to OpenAI/Anthropic?

Hey [Name],

If your AI agent uses customer order data to help with support, fulfillment, or CX — it's almost certainly sending PII (name, email, address) to whatever LLM it's using.

Depending on your privacy policy and where your customers are, that may require a DPA with your AI provider. If you're triggering SMS flows through Postscript or Attentive via agent, unconfirmed opt-in is TCPA exposure.

MurtAPI masks configurable PII fields before API responses reach the agent, and validates SMS enrollment status before any outreach trigger.

Free beta at murtapi.com. Happy to walk through what your current setup exposes.

— Ryan
