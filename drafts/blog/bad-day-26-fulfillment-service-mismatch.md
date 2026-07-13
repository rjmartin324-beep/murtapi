---
slug: bad-day-26-fulfillment-service-mismatch
title: "Bad Day #26: The Fulfillment Service Mismatch"
description: "The order is assigned to a custom fulfillment service (ShipBob, 3PL). The agent tries to mark it fulfilled directly via Shopify's fulfillment API. Shopify silently rejects it. Order sits in limbo."
date: 2025-04-27
tags: [fulfillment, shopify, 3pl, shipbob, fulfillment-services]
---

# Bad Day #26: The Fulfillment Service Mismatch

**What happens:** Your merchant uses ShipBob as their 3PL. When orders are created, Shopify automatically routes them to the ShipBob fulfillment service. Your agent tries to fulfill the order using `fulfillmentCreate` directly. Shopify returns an error: the fulfillment order is assigned to an external fulfillment service and can't be manually fulfilled. The agent's error handling doesn't catch this specific case — it treats the error as a transient failure and retries. Order sits open. ShipBob never received it because your agent's manual fulfillment attempt blocked Shopify's normal routing.

---

## How Shopify's fulfillment model works

Shopify has two fulfillment paths:

**1. Manual / merchant fulfillment:** Your agent calls `fulfillmentCreate` and provides tracking info. Shopify creates the fulfillment record.

**2. Fulfillment service:** An external service (ShipBob, ShipStation, Amazon MCF, custom 3PL) handles the fulfillment. The service has a registered `fulfillmentService` in Shopify. When orders route to it, the agent should call `fulfillmentOrderSubmitted` (or equivalent) to send it to the service — not `fulfillmentCreate`.

The two paths are mutually exclusive. `fulfillmentCreate` on a fulfillment-service-assigned order fails.

---

## Detecting the fulfillment service before acting

```graphql
query GetFulfillmentOrderDetails($orderId: ID!) {
  order(id: $orderId) {
    fulfillmentOrders(first: 5) {
      nodes {
        id
        status
        requestStatus
        fulfillmentService {
          id
          serviceName
          type  # "MANUAL", "GIFT_CARD", "FULFILLMENT_SERVICE"
        }
        assignedLocation {
          locationId
          name
        }
      }
    }
  }
}
```

Check `fulfillmentService.type`:
- `MANUAL` → use `fulfillmentCreate` with tracking info
- `FULFILLMENT_SERVICE` → use `fulfillmentOrderSubmitted` to send to the 3PL

---

## The correct fulfillment flow for external services

```typescript
async function fulfillOrder(orderId: string) {
  const fulfillmentOrders = await shopify.getFulfillmentOrders(orderId);

  for (const fo of fulfillmentOrders) {
    if (fo.fulfillmentService?.type === "FULFILLMENT_SERVICE") {
      // Send to external service — don't create fulfillment directly
      await shopify.fulfillmentOrderSubmitFulfillmentRequest({
        id: fo.id,
        message: "Please fulfill this order",
        notifyCustomer: false, // external service handles customer notification
      });
    } else {
      // Manual fulfillment — create with tracking info
      await shopify.fulfillmentCreate({
        lineItemsByFulfillmentOrder: [{ fulfillmentOrderId: fo.id }],
        trackingInfo: { number: trackingNumber, company: carrier },
        notifyCustomer: true,
      });
    }
  }
}
```

---

## When the 3PL creates the fulfillment

With a properly configured fulfillment service, the 3PL creates the Shopify fulfillment record when they ship. Your agent should listen for `fulfillments/create` webhooks (not create them) and use that event for downstream actions like customer notifications and tracking updates.

The agent's role is to:
1. Submit the fulfillment order request to the service
2. Wait for the `fulfillments/create` webhook from the service
3. Act on the webhook (send tracking email, update CRM, etc.)

Not to create fulfillments directly on service-assigned orders.

---

## The silent rejection problem

Shopify's error on `fulfillmentCreate` for a service-assigned order:

```json
{
  "errors": {
    "base": ["Fulfillment service must handle this fulfillment order"]
  }
}
```

This is a 422, not a 5xx. Agents that classify 422 as "retry" will retry indefinitely on this. Agents that classify 422 as "fix the payload" will surface an alert. Only the latter is correct — this error requires a code change, not a retry.

---

## Summary

- Check `fulfillmentService.type` on fulfillment orders before attempting to fulfill
- Service-assigned orders: use `fulfillmentOrderSubmitFulfillmentRequest`, not `fulfillmentCreate`
- Manual orders: use `fulfillmentCreate` with tracking info
- Listen for `fulfillments/create` webhooks from the 3PL — don't create them yourself
- Classify 422 "fulfillment service must handle this" as a code bug, not a transient error
