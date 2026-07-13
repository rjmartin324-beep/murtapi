---
slug: bad-day-25-inventory-location-blindspot
title: "Bad Day #25: The Inventory Location Blindspot"
description: "Shopify multi-location is enabled. The agent reserves inventory at the wrong location. Item shows as reserved in New York. The actual stock is in LA. Order can't ship."
date: 2025-04-26
tags: [inventory, shopify, multi-location, fulfillment, locations]
---

# Bad Day #25: The Inventory Location Blindspot

**What happens:** Your merchant enables Shopify multi-location inventory — three warehouses in three cities. Your agent was built before multi-location was enabled. It calls `inventoryAdjustQuantities` without specifying a location ID. Shopify applies the reservation to the primary location by default. The product is out of stock at the primary location. The actual available inventory is at the secondary location. The agent thinks the reservation succeeded; in reality, it just went negative at the wrong location.

---

## The single-location assumption

Most Shopify agent tutorials and SDK examples show inventory adjustments without location IDs:

```graphql
mutation {
  inventoryAdjustQuantities(input: {
    reason: "reservation",
    changes: [{ inventoryItemId: "gid://shopify/InventoryItem/123", delta: -1 }]
  }) {
    inventoryAdjustmentGroup { reason }
  }
}
```

This worked fine before multi-location. With multi-location enabled, Shopify requires an explicit `locationId` in each change. Without it, behavior depends on the API version — some versions apply to the first enabled location, others reject the call.

---

## Finding the right location for an order

When an order comes in, you need to determine which location(s) can fulfill it. The correct flow:

```graphql
# 1. Fetch the order's assigned fulfillment orders
query GetFulfillmentOrders($orderId: ID!) {
  order(id: $orderId) {
    fulfillmentOrders(first: 5) {
      nodes {
        id
        assignedLocation {
          locationId
          name
        }
        lineItems(first: 10) {
          nodes {
            id
            variant { id inventoryItemId }
            remainingQuantity
          }
        }
      }
    }
  }
}
```

Shopify's fulfillment order system automatically assigns each fulfillment order to a location based on inventory routing rules. Your agent should use the `assignedLocation.locationId` from the fulfillment order — not hardcode a location or guess from the product.

---

## The inventory levels query

Before reserving inventory, verify availability at the assigned location:

```graphql
query CheckInventoryAtLocation($inventoryItemId: ID!, $locationId: ID!) {
  inventoryLevel(id: "gid://shopify/InventoryLevel/${inventoryItemId}?location_id=${locationId}") {
    available
    incoming
    committed
    location { name }
  }
}
```

If `available <= 0` at the assigned location, don't adjust — surface the stockout condition rather than forcing a negative reservation.

---

## The location ID management problem

With multi-location, you now have N location IDs to manage. Store them:

```typescript
// Cache location IDs at startup (rarely change)
const LOCATIONS = await shopify.getLocations(); // returns id, name, isActive
const PRIMARY_WAREHOUSE = LOCATIONS.find(l => l.name === "Main Warehouse")!;
const fulfillmentLocationMap: Record<string, string> = {
  "us-east": LOCATIONS.find(l => l.name === "NJ Warehouse")!.id,
  "us-west": LOCATIONS.find(l => l.name === "LA Warehouse")!.id,
  "eu": LOCATIONS.find(l => l.name === "Amsterdam")!.id,
};
```

Never hardcode location GIDs in your code — they change when stores migrate or locations are recreated.

---

## MurtAPI's location-aware inventory handling

MurtAPI's `proxy_request` tool for Shopify inventory operations automatically fetches the order's assigned fulfillment orders and injects the correct `locationId` when not provided. If the agent sends an `inventoryAdjustQuantities` call without a location ID, the gateway:

1. Fetches the order's fulfillment orders to find the assigned location
2. Injects `locationId` into the mutation variables
3. Returns the adjusted result with location metadata included

Single-location stores are unaffected — the behavior is additive.

---

## Summary

- Multi-location inventory requires explicit `locationId` on all inventory mutations
- Use fulfillment order assignment to determine the correct location per order — don't guess
- Check inventory levels at the specific location before reserving
- Cache location IDs by name — don't hardcode GIDs
- If your agent was built before multi-location was enabled, audit all inventory mutations
