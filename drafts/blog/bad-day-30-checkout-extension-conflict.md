---
slug: bad-day-30-checkout-extension-conflict
title: "Bad Day #30: The Checkout Extension Conflict"
description: "The agent submits a checkout. A custom checkout extension modifies the cart — adds a gift with purchase, applies a discount, changes shipping. The agent's next validation step fails because the checkout state is no longer what it wrote."
date: 2025-04-30
tags: [shopify, checkout, extensions, validation, checkout-ui]
---

# Bad Day #30: The Checkout Extension Conflict

**What happens:** Your agent builds a checkout via the Shopify Storefront API — adds line items, sets shipping address, applies a discount code. It then validates the total before proceeding. Between the agent's discount application and its validation call, a checkout UI extension fires — it detects a qualifying purchase and adds a free gift to the cart. The agent's expected total is now wrong. Its validation fails, it errors, and it abandons the checkout. The customer loses the free gift and their checkout session.

---

## What checkout extensions can modify

Shopify checkout UI extensions can run JavaScript that modifies the checkout session. Extensions commonly:
- Add free gifts (gift with purchase)
- Apply automatic discounts
- Add upsell line items
- Change shipping rates (via Shipping and Delivery extensions)
- Add order notes and attributes
- Apply subscription upgrades

All of these can fire after your agent has submitted data to the checkout. Your agent's view of the checkout becomes stale the moment an extension modifies it.

---

## The stale-read problem

```
[Agent]   → addLineItems: { sku: "SNEAKER", qty: 1 }
[Agent]   → applyDiscount: "SUMMER20"
[Agent]   → getCheckout: total = $96.00
[Extension] → addGiftToCart: { sku: "GIFT-BAG", qty: 1, price: 0 }
[Agent]   → validate: expected $96.00, actual $96.00 (gift is free — but lineItems changed)
[Agent]   → submitPayment (assumes no line item changes since last read)
[Shopify] → payment submitted with stale line item snapshot
```

The total may still match, but line item counts, fulfillment requirements, and shipping calculations may have changed.

---

## The correct pattern: re-fetch before any final action

Before submitting payment or completing checkout, always re-fetch the current checkout state:

```typescript
async function completeCheckout(checkoutId: string, paymentInfo: PaymentInfo) {
  // Re-fetch right before payment — this is the source of truth
  const currentCheckout = await shopify.getCheckout(checkoutId);

  // Validate against current state, not against what you wrote
  const validationResult = await validateCheckoutState(currentCheckout, {
    originalLineItems: agentOriginalLineItems,
    allowExtensionAdditions: true, // free gifts, upsells are expected
    maxPriceIncrease: 0, // agent should never see price go up unexpectedly
  });

  if (!validationResult.safe) {
    throw new CheckoutConflictError(
      `Checkout modified unexpectedly: ${validationResult.reason}`
    );
  }

  await shopify.checkoutPaymentCreate(checkoutId, paymentInfo);
}
```

---

## What to allow vs reject

When re-fetching before payment, distinguish between expected and unexpected changes:

**Allow:**
- Free gift additions (price = $0)
- Automatic discount applications (total decreases)
- Extension-applied order notes and attributes

**Reject (surface for review):**
- Unexpected price increases
- Line item removals (agent's items were removed)
- Shipping method changes that the agent didn't make

```typescript
function validateCheckoutState(
  current: Checkout,
  expected: CheckoutExpectation
): ValidationResult {
  const unexpectedPriceIncrease =
    parseFloat(current.totalPrice) > parseFloat(expected.maxTotal);

  const missingLineItems = expected.requiredLineItems.filter(
    req => !current.lineItems.some(cur => cur.variantId === req.variantId)
  );

  if (unexpectedPriceIncrease || missingLineItems.length > 0) {
    return { safe: false, reason: "Unexpected checkout modification" };
  }

  return { safe: true };
}
```

---

## Testing with extensions

Checkout extension conflicts are nearly impossible to catch in development unless you explicitly test with the extensions enabled. When testing agent checkout flows:

1. Enable all active checkout extensions in your test environment
2. Test the full checkout flow including the extension trigger conditions
3. Verify the agent handles the modified cart correctly

If you're building for a merchant who has extensions installed, get the extension list before writing your checkout integration.

---

## Summary

- Checkout extensions run between your agent's writes and reads — the checkout state changes under you
- Always re-fetch checkout state immediately before payment submission
- Allow expected modifications (free gifts, automatic discounts) but reject unexpected price increases
- Validate against current state, not against what you wrote earlier
- Test checkout flows with all active extensions enabled — extension conflicts only appear in complete flows
