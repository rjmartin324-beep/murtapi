---
slug: bad-day-17-metafield-overwrite
title: "Bad Day #17: The Metafield Overwrite"
description: "Two agent instances write to the same Shopify metafield simultaneously. One update silently overwrites the other. Data is lost with no error, no log, no indication anything went wrong."
date: 2025-04-18
tags: [metafields, concurrency, shopify, race-conditions, locking]
---

# Bad Day #17: The Metafield Overwrite

**What happens:** Agent A reads a customer's `custom.loyalty_points` metafield: 500 points. Agent B reads the same metafield: 500 points. Agent A adds 100 (earned from a purchase), writes 600. Agent B adds 50 (earned from a review), writes 550. Last write wins. The customer should have 650 points. They have 550. 100 points silently vanished.

---

## Why Shopify metafields have no built-in concurrency control

Shopify's `metafieldsSet` mutation is a simple write — no optimistic locking, no version field, no conditional update. There is no "only write if value is still X" capability in the API. Any write succeeds regardless of what happened since your read.

This is fine for single-agent workflows where writes are sequential. It's a data loss vector for multi-agent systems or any agent that might run multiple instances.

---

## The classic read-modify-write race

```
Time | Agent A          | Agent B
-----|------------------|------------------
 0ms | Read: 500 points | Read: 500 points
10ms | Add 100 → 600    |
15ms |                  | Add 50 → 550
20ms | Write: 600       |
25ms |                  | Write: 550  ← wins, 600 lost
```

This race is narrow enough that it rarely happens in development. In production with concurrent requests, background workers, and retry loops, it happens regularly.

---

## Three approaches to fix it

**Option 1: Serialized writes via a queue**

Route all metafield updates through a queue. One writer at a time. The queue holds pending updates and applies them atomically:

```typescript
await queue.add("metafield-update", {
  customerId: customer.id,
  namespace: "custom",
  key: "loyalty_points",
  operation: { type: "increment", amount: 100 },
});
```

The queue worker processes updates sequentially for the same resource key. No parallel writes possible.

**Option 2: Optimistic locking in your own system**

Maintain a version number for each metafield in your own database. On write, include the version in the payload. If the version in your DB doesn't match the version at time of read, reject the write and retry:

```typescript
const current = await db.metafieldState.findOne({ customerId, key: "loyalty_points" });
if (current.version !== readVersion) {
  throw new ConflictError("Metafield was updated by another process — retry");
}
await db.metafieldState.update({ value: newValue, version: readVersion + 1 });
await shopify.metafieldsSet({ ... });
```

**Option 3: Atomic increment semantics**

For numeric fields, avoid read-modify-write entirely. Track increments separately and apply them in a batch:

```typescript
// Don't: read current value, add, write back
// Do: log the increment, apply in batch
await incrementLog.add({ customerId, amount: 100, reason: "purchase", timestamp: now });
// A separate reconciliation job applies all pending increments atomically via queue
```

---

## Which fields are highest risk

Metafields most likely to suffer concurrent writes:
- Points/credits balances (multiple events can trigger simultaneously)
- Review/rating counts
- Any counter that multiple agents update
- Status flags that multiple triggers can set

Fields that are low risk: descriptive text set by a single process (product SEO description, custom labels). These are typically set by one source and rarely conflict.

---

## MurtAPI's write conflict detection

MurtAPI's `check_mutation_safety` tool detects concurrent write risk for metafield operations. If it sees an identical `metafieldsSet` for the same `{ownerId, namespace, key}` in flight or completed within the last 100ms, it returns a conflict warning before the second write proceeds.

---

## Summary

- Shopify `metafieldsSet` has no built-in optimistic locking — last write wins
- Race conditions are narrow in dev, common in production with concurrent agents
- Serialize writes through a queue for high-contention fields
- Use increment logs instead of read-modify-write for numeric counters
- Track write timing and detect concurrent writes before they cause silent data loss
