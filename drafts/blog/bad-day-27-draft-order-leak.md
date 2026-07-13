---
slug: bad-day-27-draft-order-leak
title: "Bad Day #27: The Draft Order Leak"
description: "The agent creates draft orders for quote generation and abandoned cart recovery. It never cleans them up. 10,000 orphaned draft orders later, the merchant's admin is unusable and 40 products appear out of stock."
date: 2025-04-28
tags: [shopify, draft-orders, cleanup, inventory, ttl]
---

# Bad Day #27: The Draft Order Leak

**What happens:** Your agent creates a draft order as part of a quote workflow — customer requests a custom bundle price, agent creates a draft to preview the total. Quotes get abandoned 70% of the time. Each abandoned quote leaves an open draft order. After 90 days, there are 8,000 open drafts. Shopify doesn't charge for them, but they:

1. Hold inventory reservations (draft orders reserve stock in some configurations)
2. Show up in admin searches and create noise for the merchant's team
3. Consume API rate limits when anything queries open orders
4. Eventually make the admin unusably slow

---

## Why draft orders accumulate

Draft orders are designed for merchant use — salespeople creating manual orders for B2B customers. They expect humans to manage the lifecycle. Agents creating drafts programmatically:

- Create far more than humans do (automated triggers, not manual creation)
- Have no inherent "I'll clean this up" behavior
- Don't have UI reminders that open drafts exist

---

## The inventory reservation impact

Shopify's draft order inventory behavior changed in 2023: draft orders now support `inventoryReservation` settings. If your draft orders have `reserveInventoryUntil` set, they actively hold inventory and can prevent other orders from fulfilling.

Even without explicit reservation, draft orders appear in inventory reporting and can confuse the merchant's stock views.

---

## TTL-based cleanup

Set a `reserveInventoryUntil` timestamp on every draft order created by an agent, and schedule cleanup:

```typescript
async function createAgentDraftOrder(params: DraftOrderParams): Promise<string> {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const draft = await shopify.draftOrderCreate({
    input: {
      ...params,
      reserveInventoryUntil: expiresAt.toISOString(),
      tags: ["agent-created", `expires:${expiresAt.toISOString()}`],
    }
  });

  // Schedule cleanup job
  await queue.add(
    "cleanup-draft-order",
    { draftOrderId: draft.id },
    { delay: 24 * 60 * 60 * 1000 + 60000 } // 24h + 1min buffer
  );

  return draft.id;
}

// Cleanup job
queue.process("cleanup-draft-order", async (job) => {
  const { draftOrderId } = job.data;
  const draft = await shopify.getDraftOrder(draftOrderId);

  // Only delete if still open (not completed)
  if (draft && draft.status === "open") {
    await shopify.draftOrderDelete(draftOrderId);
  }
});
```

---

## Batch cleanup for existing drafts

If you already have thousands of open drafts, a one-time batch cleanup:

```typescript
async function cleanupOrphanedDraftOrders(olderThanDays: number = 7) {
  let cursor: string | undefined;

  do {
    const { draftOrders, pageInfo } = await shopify.graphql(
      DRAFT_ORDERS_QUERY,
      {
        first: 50,
        after: cursor,
        query: `status:open tag:agent-created created_at:<${daysAgo(olderThanDays)}`,
      }
    );

    for (const draft of draftOrders) {
      await shopify.draftOrderDelete(draft.id);
      await sleep(100); // rate limit headroom
    }

    cursor = pageInfo.hasNextPage ? pageInfo.endCursor : undefined;
  } while (cursor);
}
```

Run this as a cron job weekly. Use the `agent-created` tag to avoid deleting drafts that humans created intentionally.

---

## Tagging strategy

All agent-created drafts should have:
1. `agent-created` — identifies machine-generated drafts
2. `expires:{ISO_DATE}` — explicit expiry timestamp
3. `purpose:{use_case}` — what the draft was for (quote, abandoned-cart, etc.)

This lets you filter, audit, and bulk-clean without touching human-created drafts.

---

## MurtAPI's draft order TTL

MurtAPI automatically tags agent-created draft orders with expiry metadata and schedules cleanup jobs. The TTL is configurable per use case (quote drafts: 48h; abandoned cart drafts: 6h). Cleanup runs as a managed background job — your agent doesn't need to schedule its own cleanup.

---

## Summary

- Agent-created draft orders accumulate fast and are never self-cleaning
- Set `reserveInventoryUntil` to limit inventory impact
- Tag all agent drafts with `agent-created` and an expiry timestamp
- Schedule explicit cleanup jobs at creation time — don't rely on remembering to clean up later
- Run weekly batch cleanup as a safety net; delete open drafts older than your TTL
