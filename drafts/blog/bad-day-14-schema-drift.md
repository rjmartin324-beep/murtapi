---
slug: bad-day-14-schema-drift
title: "Bad Day #14: The Schema Drift"
description: "Shopify renames a field. Your agent keeps reading the old name and gets null. No error thrown. Orders get processed on missing data — silently wrong."
date: 2025-04-15
tags: [schema, shopify, api-versioning, graphql, validation]
---

# Bad Day #14: The Schema Drift

**What happens:** Shopify releases a new API version. A field your agent relies on is renamed, moved, or deprecated. Your agent's GraphQL query still compiles — GraphQL fields just return null when not present. Your agent reads null, passes it downstream, and makes decisions on missing data.

No error. No alert. Just quietly wrong behavior until a customer notices.

---

## The Shopify API versioning model

Shopify uses quarterly API versioning: `2024-01`, `2024-04`, `2024-07`, `2024-10`, `2025-01`. Each version is supported for 12 months. When a version is sunset, requests to that version still work for a grace period — but deprecated fields start returning null in the current version before the old version is removed.

The dangerous window: your agent is pinned to `2024-07`, Shopify adds `financialStatus` deprecation notice in `2025-01`, the old field returns null in `2025-01` but your agent is hitting `2024-07` so everything looks fine. You upgrade to `2025-01` for other reasons. Now `financialStatus` is null for all orders. Your agent's fulfillment logic fails silently.

---

## Real fields that have changed

- `Fulfillment.trackingCompany` → nested under `Fulfillment.trackingInfo.company` (2023)
- `Product.images` edge format changed in 2024
- `Order.customer` is now nullable on guest checkouts (always was, but previous handling broke)
- `LineItem.variant` can be null for legacy products deleted from the catalog

---

## The null propagation problem

GraphQL is particularly dangerous here because missing fields return null, not errors. Your TypeScript type system may declare a field as non-null even though the API returns null in practice:

```typescript
// This compiles fine
const trackingNumber = fulfillment.trackingNumbers[0]; // runtime: undefined
const label = `Your order ships via ${trackingNumber.toUpperCase()}`; // crash

// The GraphQL response was:
// { fulfillment: { trackingNumbers: [] } }
// Agent expected at least one tracking number — field wasn't renamed, just empty
```

---

## Defensive field access

Always validate critical fields before acting on them:

```typescript
function extractTrackingInfo(fulfillment: ShopifyFulfillment): TrackingInfo | null {
  if (!fulfillment.trackingNumbers?.length) {
    return null; // explicit null, not assumed present
  }
  return {
    number: fulfillment.trackingNumbers[0],
    company: fulfillment.trackingCompany ?? "Unknown",
    url: fulfillment.trackingUrls?.[0] ?? null,
  };
}
```

For fields that must be present for an operation to be valid, fail explicitly:

```typescript
const price = order.totalPriceSet?.shopMoney?.amount;
if (!price) {
  throw new Error(`Order ${order.id} missing price data — schema drift suspected`);
}
```

A thrown error that surfaces in your observability stack is infinitely better than null propagating silently through fulfillment logic.

---

## Version-pinning strategy

Pin your API version explicitly and treat version upgrades as deployments:

1. Pin to a specific version: `https://my-shop.myshopify.com/admin/api/2025-01/graphql.json`
2. Before upgrading, run integration tests against the new version in staging
3. Check Shopify's "breaking changes" section in each version's changelog
4. Upgrade versions deliberately — not as a side effect of updating the SDK

---

## MurtAPI's schema normalization

MurtAPI normalizes field naming across API versions. When Shopify renames a field between versions, MurtAPI's response transformer maps both names to a consistent schema. Your agent always sees `fulfillment.trackingNumber` regardless of which API version returned `trackingNumbers` vs `trackingNumber`.

When a normalization isn't possible — a field genuinely disappeared — MurtAPI surfaces a schema drift warning in the response metadata rather than silently returning null.

---

## Summary

- Shopify's GraphQL returns null for missing fields — no error thrown
- Deprecated fields return null in newer API versions before the old version is removed
- Pin API versions explicitly and treat upgrades as deployments
- Validate critical fields before acting on them — fail loudly on null
- Monitor for null where you expect values — schema drift shows up as null spikes in field access logs
