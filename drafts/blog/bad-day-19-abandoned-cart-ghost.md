---
slug: bad-day-19-abandoned-cart-ghost
title: "Bad Day #19: The Abandoned Cart Ghost"
description: "The abandoned cart webhook fires after the customer already completed the purchase. The agent sends a recovery email. Customer thinks their order didn't go through — panics, contacts support."
date: 2025-04-20
tags: [webhooks, abandoned-cart, checkout, event-ordering, shopify]
---

# Bad Day #19: The Abandoned Cart Ghost

**What happens:** A customer adds items to their cart at 2pm, hesitates, then completes the purchase at 2:47pm. Shopify sends the `checkouts/create` webhook at 2pm. Due to webhook delivery delays (load, retries, your endpoint being briefly slow), the abandoned cart webhook arrives at your agent at 3:05pm — 18 minutes after the purchase was completed.

Your agent doesn't know about the completed order. It sends the recovery email. "Hey, you left something behind!" The customer already has a confirmation email in their inbox. They panic that something went wrong. Support ticket created.

---

## Why this happens

Webhooks are not real-time. Shopify, Klaviyo, and every other platform send webhooks asynchronously and retry on failure. The time between an event occurring and your endpoint receiving the webhook varies from milliseconds to hours depending on platform load and your endpoint's response time.

Abandoned cart flows are particularly prone to this because:

1. The relevant event sequence spans 30-60 minutes
2. Multiple webhooks are involved (`checkouts/create`, `checkouts/update`, `orders/create`)
3. Delivery order is not guaranteed — `orders/create` can arrive before `checkouts/update`

---

## The correct validation before sending recovery flows

Before sending any abandoned cart recovery email or SMS, your agent must check current order state:

```typescript
async function handleAbandonedCartWebhook(checkout: ShopifyCheckout) {
  // Wait for a brief settling window after receiving the webhook
  // (not a sleep — schedule as a delayed job)
  await scheduleDelayedCheck(checkout.token, { delayMinutes: 5 });
}

async function validateAndSendRecovery(checkoutToken: string) {
  // Re-fetch current checkout state
  const checkout = await shopify.getCheckout(checkoutToken);

  // Check if completed
  if (checkout.completedAt) {
    // Order was placed — skip recovery
    return;
  }

  // Check if an order was created with this checkout as source
  const matchingOrder = await shopify.getOrderByCheckoutToken(checkoutToken);
  if (matchingOrder) {
    // Order exists — skip recovery
    return;
  }

  // Only now send recovery email/SMS
  await sendAbandonedCartEmail(checkout);
}
```

The key: never act on a checkout webhook without re-fetching current state at send time.

---

## The event ordering problem

You may also receive `orders/create` after `checkouts/create` due to out-of-order delivery. This means your agent's internal state can be:

```
[2pm]  checkouts/create arrives → mark checkout as "abandoned candidate"
[3pm]  abandoned cart job fires → check state
[3pm]  orders/create arrives → mark checkout as "completed"
       ^ these two may arrive simultaneously, racing
```

Use distributed locks when transitioning checkout state to prevent the recovery send and the completion marking from running simultaneously:

```typescript
const lock = await redis.set(`checkout:${token}:lock`, "1", "NX", "EX", 30);
if (!lock) return; // another process is handling this checkout right now
```

---

## Klaviyo's built-in safeguard

If you're using Klaviyo's native Shopify integration for abandoned cart, it has a built-in check: it won't send if the email address associated with the checkout has placed an order in the past hour. This doesn't work if you're triggering flows via API — you're bypassing Klaviyo's native de-duplication.

When triggering Klaviyo flows via API, replicate this check:

```typescript
const recentOrder = await shopify.getRecentOrderByEmail(checkout.email, { withinHours: 2 });
if (recentOrder) return; // customer already bought — don't recover
```

---

## Summary

- Webhook delivery is delayed — the customer may have already purchased by the time you receive the abandoned cart event
- Always re-fetch current checkout state before sending recovery flows
- Add a settling window (5-10 minutes) between receiving the webhook and acting
- Use locks to prevent race conditions between completion marking and recovery sending
- Check for recent orders by email as a final guard before any outreach
