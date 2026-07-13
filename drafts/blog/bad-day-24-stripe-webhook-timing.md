---
slug: bad-day-24-stripe-webhook-timing
title: "Bad Day #24: The Stripe Webhook Timing Gap"
description: "Stripe sends payment.succeeded before Shopify sends order.created. Your agent processes the payment, tries to fetch the order, gets a 404. Fulfillment fails for a paid order."
date: 2025-04-25
tags: [stripe, shopify, webhooks, event-ordering, timing]
---

# Bad Day #24: The Stripe Webhook Timing Gap

**What happens:** Your checkout uses Stripe as the payment processor and Shopify as the order management system. Stripe fires `payment_intent.succeeded` immediately when the payment clears. Shopify's `orders/create` webhook fires when Shopify creates the order record — which happens after a payment confirmation round-trip to Stripe, order processing, fraud analysis, and webhook dispatch.

The Stripe event lands at your agent 200ms after payment. The Shopify order event lands 3-8 seconds later. If your agent acts on the Stripe event immediately and tries to fetch the Shopify order to start fulfillment, it gets a 404 — the order doesn't exist yet.

---

## The gap in numbers

Real-world timing (varies by Shopify load and plan):

| Event | Typical arrival after checkout |
|-------|-------------------------------|
| Stripe `payment_intent.succeeded` | 100-300ms |
| Shopify `orders/create` (webhook) | 2-10 seconds |
| Shopify `orders/create` (REST/GraphQL) | 3-15 seconds |

On high-load days (BFCM, drops), the Shopify order creation can lag 30-60 seconds after payment.

---

## Why agents act on the Stripe event

The Stripe payment event arrives first and is highly reliable. Developers often use it as the trigger for fulfillment workflows because:
- It's the authoritative "payment was received" signal
- It contains payment details needed for order processing
- It arrives faster than the Shopify order event

The problem: Stripe has the payment. Shopify has the order. You need both to fulfill.

---

## The polling approach (naive, wasteful)

```typescript
async function onStripePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const shopifyOrderId = paymentIntent.metadata.shopify_order_id;

  // Polling loop — terrible for rate limits, burns API credits
  let order = null;
  for (let i = 0; i < 10; i++) {
    order = await shopify.getOrder(shopifyOrderId);
    if (order) break;
    await sleep(2000);
  }

  if (!order) throw new Error("Shopify order not found after 20 seconds");
  await fulfillOrder(order, paymentIntent);
}
```

This burns Shopify API credits, adds 0-20 seconds of latency, and fails if the order takes longer than 20 seconds to appear.

---

## The correct approach: dual-event fulfillment trigger

Wait for both events before proceeding. Use a shared state store to record when each event arrives, and trigger fulfillment only when both are present:

```typescript
// On Stripe payment_intent.succeeded
async function onStripePayment(paymentIntent: Stripe.PaymentIntent) {
  const orderId = paymentIntent.metadata.shopify_order_id;
  await eventStore.markReceived(`payment:${orderId}`, paymentIntent);
  await tryFulfillment(orderId);
}

// On Shopify orders/create
async function onShopifyOrderCreated(order: ShopifyOrder) {
  await eventStore.markReceived(`order:${order.id}`, order);
  await tryFulfillment(order.id);
}

async function tryFulfillment(orderId: string) {
  const payment = await eventStore.get(`payment:${orderId}`);
  const order = await eventStore.get(`order:${orderId}`);

  if (!payment || !order) return; // one event hasn't arrived yet

  // Both events present — safe to fulfill
  await fulfillOrder(order, payment);
}
```

Set TTLs on both event store entries (24 hours) to handle cases where one event never arrives.

---

## The timeout case

If the Shopify `orders/create` never arrives (rare but happens on failed orders), the payment intent may be confirmed but the order doesn't exist. Handle this:

```typescript
// Scheduled check: 15 minutes after payment, if order never arrived
async function handleMissingOrderTimeout(orderId: string) {
  const payment = await eventStore.get(`payment:${orderId}`);
  if (!payment) return; // payment also expired — nothing to do

  const order = await eventStore.get(`order:${orderId}`);
  if (order) return; // order arrived, already handled

  // Payment confirmed, order missing — investigate
  await alertOps({
    issue: "Payment confirmed but Shopify order not created",
    stripePaymentIntentId: payment.id,
    shopifyOrderId: orderId,
    amount: payment.amount,
  });
}
```

---

## MurtAPI's event correlation

MurtAPI's webhook relay includes event correlation for cross-platform workflows. When configured, it holds Stripe payment events for up to 30 seconds waiting for the corresponding Shopify order event. If both arrive, it delivers a combined event to your agent with both payloads. If only one arrives within the window, it delivers it with a `partnerEventPending: true` flag so your agent knows to expect the counterpart.

---

## Summary

- Stripe payment events arrive 2-10 seconds before Shopify order events
- Never act on the Stripe event alone if you need Shopify order data
- Use dual-event triggering: wait for both events before proceeding with fulfillment
- Set a timeout handler for cases where one event never arrives
- Don't poll Shopify — use event-driven correlation with a shared state store
