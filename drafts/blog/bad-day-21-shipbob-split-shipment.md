---
slug: bad-day-21-shipbob-split-shipment
title: "Bad Day #21: The ShipBob Split Shipment"
description: "The agent expects one tracking number per order. ShipBob splits the order across 3 fulfillment centers and generates 3 tracking numbers. The agent's single-tracking logic breaks — customer gets partial fulfillment notification or none."
date: 2025-04-22
tags: [shipbob, fulfillment, tracking, multi-warehouse, shipping]
---

# Bad Day #21: The ShipBob Split Shipment

**What happens:** Your agent fulfills an order through ShipBob. The order has 5 items — 3 are in Chicago, 2 are in LA. ShipBob splits it into two shipments with two tracking numbers. Your agent's fulfillment logic assumes one tracking number per order. It stores the first tracking number, marks the order as fulfilled, and ignores the second shipment. The customer gets a tracking notification for the Chicago package but never hears about the LA package.

---

## Why agents assume one tracking number

Most fulfillment tutorials, Shopify examples, and simple integrations demonstrate the single-shipment flow:

```
POST /orders/{id}/fulfillments → { tracking_number: "1Z...", tracking_url: "..." }
```

Single tracking number. Works for 80% of orders. The 20% that split across warehouses hit a different code path that wasn't planned for.

ShipBob's split shipment behavior is documented but often overlooked: if a merchant has multi-warehouse enabled, any order can be split. The trigger is inventory availability per location at time of fulfillment. It's not predictable upfront.

---

## ShipBob's fulfillment API structure for split shipments

When ShipBob splits an order, its fulfillment API returns multiple fulfillment objects:

```json
{
  "fulfillments": [
    {
      "id": "FULFILLMENT_001",
      "tracking_number": "1Z123ABC",
      "tracking_url": "https://wwwapps.ups.com/...",
      "ship_date": "2025-04-20",
      "line_items": [{ "sku": "SNEAKER-BLUE-9", "quantity": 1 }],
      "warehouse_id": "CHI_01"
    },
    {
      "id": "FULFILLMENT_002",
      "tracking_number": "1Z456DEF",
      "tracking_url": "https://wwwapps.ups.com/...",
      "ship_date": "2025-04-21",
      "line_items": [{ "sku": "TSHIRT-BLACK-M", "quantity": 2 }],
      "warehouse_id": "LAX_01"
    }
  ]
}
```

An agent that takes `fulfillments[0].tracking_number` and calls it done misses the second shipment entirely.

---

## The correct fulfillment handling pattern

```typescript
async function syncShipBobFulfillment(orderId: string, shipbobFulfillments: ShipBobFulfillment[]) {
  // Handle each ShipBob fulfillment as a separate Shopify fulfillment
  for (const sbFulfillment of shipbobFulfillments) {
    const lineItemsForFulfillment = sbFulfillment.line_items.map(item => ({
      id: await getShopifyLineItemId(orderId, item.sku),
      quantity: item.quantity,
    }));

    await shopify.fulfillmentCreate({
      orderId,
      notifyCustomer: true,
      trackingInfo: {
        number: sbFulfillment.tracking_number,
        url: sbFulfillment.tracking_url,
        company: detectCarrier(sbFulfillment.tracking_number),
      },
      lineItemsByFulfillmentOrder: lineItemsForFulfillment,
    });
  }
}
```

Shopify handles multiple fulfillments per order natively — create one Shopify fulfillment per ShipBob fulfillment, each with the correct line items and tracking.

---

## Carrier detection from tracking number

ShipBob doesn't always provide the carrier name explicitly. Common patterns:

```typescript
function detectCarrier(trackingNumber: string): string {
  if (/^1Z/i.test(trackingNumber)) return "UPS";
  if (/^\d{22}$/.test(trackingNumber)) return "USPS";
  if (/^\d{12}$/.test(trackingNumber)) return "FedEx";
  if (/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(trackingNumber)) return "USPS International";
  return ""; // let Shopify detect from URL
}
```

---

## Handling partial fulfillment state

With split shipments, an order can be in "partially fulfilled" state for days — one warehouse shipped, the other hasn't. Your agent should:

1. Track per-fulfillment shipping state, not per-order
2. Only mark the full order as "complete" when all fulfillments have tracking events
3. Notify the customer about each package separately, with that package's tracking number

---

## MurtAPI's ShipBob normalization

MurtAPI normalizes ShipBob responses to always return an array of fulfillments, even for single-shipment orders. Agents don't need to handle the one-vs-many case — the response shape is consistent. Each fulfillment in the array includes carrier, tracking number, tracking URL, and the list of fulfilled line items.

---

## Summary

- ShipBob splits orders across warehouses — don't assume one tracking number per order
- Always handle `fulfillments[]` as an array, not a single value
- Create one Shopify fulfillment per ShipBob fulfillment with the correct line items
- Track fulfillment state per-package, not per-order
- Notify customers per-package with that package's tracking info
