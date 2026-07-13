---
slug: bad-day-13-dead-retry
title: "Bad Day #13: The Dead Retry"
description: "The agent gets a 500. It retries 5 times. The operation wasn't idempotent. Five orders are created, five charges processed. The mutation succeeded on the first try — the agent just didn't know."
date: 2025-04-14
tags: [idempotency, retries, mutations, shopify, stripe]
---

# Bad Day #13: The Dead Retry

**What happens:** Agent sends a mutation — create order, process refund, fulfill shipment. The upstream API returns a 500 or times out. The agent can't tell if the operation succeeded or failed. It retries with the same payload 5 times.

The operation actually succeeded on attempt 1. The other 4 retries create 4 more identical records. Five orders created. Five customers charged.

---

## Why this is hard

A 500 from Shopify or a network timeout is genuinely ambiguous. The operation may have:
1. Failed before starting — safe to retry
2. Partially completed — dangerous to retry
3. Fully succeeded, but the response was lost — retry creates a duplicate

Without idempotency infrastructure, you cannot know which case you're in. The cautious agent retries and creates duplicates. The overcautious agent doesn't retry and loses legitimate operations.

---

## The mutations that will bite you

Not all API operations are equal. Safe-to-retry (GET operations and idempotent mutations):
- `GET /orders.json` — read-only, safe to retry
- `inventorySetQuantities` with `reason: "correction"` — sets absolute value, idempotent

Never retry without idempotency keys:
- `orderCreate` — creates a new order each call
- `refundCreate` — issues a new refund each call
- `fulfillmentCreate` — creates a new fulfillment each call
- `POST /v1/charges` (Stripe) — creates a new charge each call
- `POST /v1/payment_intents` (Stripe) — creates a new payment intent each call

---

## The idempotency key pattern

For any non-idempotent mutation, generate a key before the first attempt and reuse it for all retries:

```typescript
const idempotencyKey = `order_${customerId}_${cartId}_${Date.now().toString().slice(0, -3)}`;
// Time-bucketed to the minute — retries within the same minute are safe replays
// New attempts the following minute are treated as new operations

const result = await shopify.graphql(
  CREATE_ORDER_MUTATION,
  { input: orderInput, idempotencyKey }
);
```

The key must be:
- **Generated once** before the first attempt
- **Reused identically** on all retries
- **Scoped to the operation** (not the session or the agent run)

If you generate a new key on each retry, you've defeated the purpose.

---

## Distinguishing retry-safe from retry-unsafe responses

Before retrying any failure, classify the error:

| Status | Meaning | Retry? |
|--------|---------|--------|
| 429 | Rate limited | Yes, after backoff |
| 500 | Server error | Yes, with idempotency key |
| 503 | Service unavailable | Yes, with idempotency key |
| 408 / timeout | Request timed out | Yes, with idempotency key — operation state unknown |
| 400 | Bad request | No — fix the payload |
| 401 | Unauthorized | No — fix the credentials |
| 422 | Unprocessable | No — payload was valid but violates business rules |

Never retry a 400 or 422 — they're deterministic failures. Retrying will get the same response and creates the illusion of network unreliability when the problem is the payload.

---

## MurtAPI's mutation safety registry

MurtAPI maintains a registry of every e-commerce API mutation classified as idempotent or non-idempotent. Before executing a retry, the gateway checks the registry:

- If the mutation is safe to retry: proceed
- If the mutation requires an idempotency key: check that one was provided; if not, block and return an error
- If the mutation already succeeded (key seen before): return the cached result without re-executing

Agents never create duplicate records from retries. The registry is updated as APIs add idempotency support.

---

## Summary

- Never retry non-idempotent mutations without idempotency keys
- Generate keys before the first attempt, not on each retry
- Timeouts are ambiguous — treat them as potential successes when deciding whether to retry
- Classify errors: 4xx means don't retry; 5xx and timeouts mean retry with key
- Handle mutation safety at infrastructure level — not per-agent
