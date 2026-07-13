---
slug: bad-day-20-gorgias-ticket-storm
title: "Bad Day #20: The Gorgias Ticket Storm"
description: "The agent creates a Gorgias support ticket on every API error. Overnight, 200 API errors become 200 open tickets. Support team arrives to a flooded queue with no real customers behind any of them."
date: 2025-04-21
tags: [gorgias, support, error-handling, rate-limiting, observability]
---

# Bad Day #20: The Gorgias Ticket Storm

**What happens:** Your agent is designed to create a Gorgias ticket when something goes wrong — good intent. But the ticket creation is triggered on every caught exception. During a Shopify rate limit event at 3am, the agent catches 200 throttled requests and creates 200 Gorgias tickets. The support team arrives in the morning to a flooded queue. None of the tickets have a customer on the other end. All are infrastructure noise.

---

## Why agents create ticket storms

The pattern usually looks like this:

```typescript
try {
  await shopify.fulfillOrder(orderId);
} catch (error) {
  // "Create a ticket so support knows"
  await gorgias.createTicket({
    subject: `Fulfillment error: ${error.message}`,
    status: "open",
    channel: "api",
    messages: [{ body: error.stack }],
  });
}
```

Reasonable as a one-off. Catastrophic when the error source is systemic (rate limits, downstream outage, deployment issue) and the try/catch fires hundreds of times.

---

## The classification problem

Not all errors should create Gorgias tickets. Errors fall into categories with different escalation paths:

| Error type | Example | Correct action |
|-----------|---------|----------------|
| Infrastructure | Rate limit, network timeout | Log to observability; alert ops; no ticket |
| Agent logic | Invalid state transition | Log; alert developer; no ticket |
| Customer-affecting | Order failed, email not sent | Create Gorgias ticket with customer context |
| Compliance | HMAC validation failed, PII leak | Alert security team; no public ticket |

The only errors that should create Gorgias tickets are ones where a human support agent can take customer-facing action. A rate limit error has no customer-facing action — it resolves when the rate limit clears.

---

## Deduplication and rate limiting on ticket creation

Before creating any ticket, check if one already exists for the same root cause:

```typescript
async function createTicketIfNeeded(error: AgentError, customerId?: string) {
  // Only create tickets for customer-affecting errors
  if (!error.isCustomerAffecting) {
    await alertOps(error); // goes to PagerDuty/Slack/etc, not Gorgias
    return;
  }

  // Deduplicate: don't create a second ticket for the same order
  if (customerId) {
    const existingTicket = await gorgias.getTicketsByCustomer(customerId, {
      subject: error.type,
      status: "open",
      withinHours: 24,
    });
    if (existingTicket.length > 0) return; // ticket already exists
  }

  // Rate limit ticket creation globally
  const recentCount = await redis.incr("gorgias:tickets:last_hour");
  if (recentCount > 10) {
    await alertOps(`Ticket creation rate exceeded: ${error.message}`);
    return; // stop creating tickets, alert ops instead
  }
  await redis.expire("gorgias:tickets:last_hour", 3600);

  await gorgias.createTicket({ ... });
}
```

The rate limit on ticket creation (10 per hour in the example) is a circuit breaker. If you're creating more than 10 tickets per hour, something systemic is wrong — human ops need to see that in an ops channel, not in the Gorgias queue.

---

## Alert routing

Separate your error handling into three paths:

1. **Gorgias** → customer-affecting errors with customer context. Support agents can act.
2. **Ops channel** (Slack, PagerDuty) → infrastructure errors, rate limits, agent logic failures. Engineers act.
3. **Observability** (logs, traces) → everything. No alert fatigue, just queryable record.

An error escalated to Gorgias and ops simultaneously is usually wrong — it creates double-handling.

---

## MurtAPI's error normalization

MurtAPI normalizes all downstream API errors into a consistent format with a `severity` field:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "severity": "infrastructure",
    "message": "Shopify GraphQL cost budget exhausted",
    "retryAfterMs": 4200,
    "customerAffecting": false
  }
}
```

Agents can route based on `severity` and `customerAffecting` without parsing each API's error format differently.

---

## Summary

- Don't create Gorgias tickets for infrastructure errors — they have no customer-facing action
- Classify errors before escalating: customer-affecting goes to support; infrastructure goes to ops
- Deduplicate tickets per customer and error type before creating
- Rate-limit ticket creation as a circuit breaker against storms
- Route errors to the right channel; Gorgias queue is for customers, not infrastructure noise
