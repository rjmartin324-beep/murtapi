---
slug: bad-day-28-product-feed-race
title: "Bad Day #28: The Product Feed Race"
description: "Your agent updates product prices via the API at the same time a scheduled Shopify price change fires. Both writes succeed. The final price is whichever write landed last — indeterminate."
date: 2025-04-29
tags: [shopify, pricing, race-conditions, scheduled-changes, products]
---

# Bad Day #28: The Product Feed Race

**What happens:** You have a scheduled price drop: "Blue Sneakers go from $120 to $99 at midnight tonight." Your agent is running a flash sale: it drops all footwear by 10% at 11:58pm. At midnight, Shopify's price automation also fires. Both writes hit the variant price field within seconds of each other. The final price is $99 or $89 depending on which write won the race. Nobody intended $89. Nobody intended non-determinism.

---

## Why pricing races are common for agents

Agents that manage pricing act on triggers: "competitor dropped price," "inventory is low," "flash sale begins." These triggers often align with peak shopping windows — which is exactly when scheduled price changes also run. Midnight, hour boundaries, sale start times.

The overlap isn't coincidence. Both the agent's pricing logic and the merchant's scheduled automation are optimized for the same moments.

---

## The race condition in detail

```
T+0.000s — Shopify scheduled change triggers: write $99 for variant gid://...
T+0.003s — Agent pricing logic runs: write $89 (10% off $99... except it computed 10% off $120)
T+0.003s — Both writes are in-flight simultaneously
T+0.004s — Shopify applies $99 (first write lands)
T+0.004s — Shopify applies $89 (second write lands, overwrites $99)
T+0.005s — Customer sees $89. Agent intended $89 off $120 = $108. Nobody intended $89.
```

The problem compounds: the agent computed 10% off the **pre-change** price ($120), not the scheduled price ($99). Even if the agent "won" the race and its price landed, the resulting price wasn't what anyone intended.

---

## Prevention: read current price before computing new price

Always re-fetch the current price immediately before writing, not from a cached value:

```typescript
async function applyFlashSaleDiscount(variantId: string, discountPercent: number) {
  // Fetch the CURRENT price right now, not from cache
  const variant = await shopify.getVariant(variantId);
  const currentPrice = parseFloat(variant.price);

  const newPrice = (currentPrice * (1 - discountPercent / 100)).toFixed(2);

  await shopify.productVariantUpdate({
    id: variantId,
    price: newPrice,
  });

  return { previousPrice: currentPrice, newPrice: parseFloat(newPrice) };
}
```

This doesn't fully solve the race — the price could change between your read and your write — but it ensures your math is based on current reality, not stale cached data.

---

## Prevention: check for pending price changes before writing

Shopify's price rules and scheduled changes are queryable:

```graphql
query GetPendingPriceChanges($variantId: ID!) {
  productVariant(id: $variantId) {
    contextualPricing(context: { country: US }) {
      price { amount }
    }
    # Also query price rules affecting this variant
  }
}
```

Before applying a price change, check if there's a scheduled change within the next 10 minutes. If so, either:
- Wait until after the scheduled change and apply relative to the new price
- Skip the agent's price change and let the scheduled one take effect

---

## The locking approach

For high-value pricing operations, use a distributed lock on the variant ID:

```typescript
const lock = await redis.set(`price:lock:${variantId}`, agentId, "NX", "EX", 30);
if (!lock) {
  throw new Error(`Variant ${variantId} price update in progress — try again in 30s`);
}

try {
  await applyFlashSaleDiscount(variantId, 10);
} finally {
  await redis.del(`price:lock:${variantId}`);
}
```

This works for agent-vs-agent races. It doesn't prevent races against Shopify's internal price automation (which doesn't respect your Redis locks). For those, the only solution is a price change audit after writing.

---

## Post-write validation

After a price update, verify the price that actually landed:

```typescript
async function validatePriceUpdate(variantId: string, expectedPrice: string): Promise<void> {
  await sleep(500); // brief settle
  const variant = await shopify.getVariant(variantId);
  if (variant.price !== expectedPrice) {
    await alertOps({
      issue: "Price race condition detected",
      variantId,
      expectedPrice,
      actualPrice: variant.price,
      diff: parseFloat(variant.price) - parseFloat(expectedPrice),
    });
  }
}
```

This catches races that already happened and surfaces them for review rather than letting wrong prices sit.

---

## Summary

- Pricing races happen when agent and scheduled automations both act at the same moment
- Always read current price before computing new price — never compute relative to cached values
- Check for pending scheduled changes before writing
- Use distributed locks for agent-vs-agent race prevention
- Validate that the price that landed is the price you intended — catch races post-write
