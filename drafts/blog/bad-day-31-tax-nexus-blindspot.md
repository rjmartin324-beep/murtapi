---
slug: bad-day-31-tax-nexus-blindspot
title: "Bad Day #31: The Tax Nexus Blindspot"
description: "Your agent creates orders across states without triggering Avalara or TaxJar. Tax liability accumulates silently. The merchant gets a state tax audit and owes three years of uncollected sales tax plus penalties."
date: 2025-05-01
tags: [taxes, avalara, taxjar, nexus, compliance, shopify]
---

# Bad Day #31: The Tax Nexus Blindspot

**What happens:** Your agent creates orders programmatically through the Shopify API. Shopify's automatic tax calculation runs on storefront checkouts — but agent-created orders via `orderCreate` don't automatically trigger the same tax calculation unless you explicitly include tax line items or tell Shopify to calculate them.

The merchant's Avalara or TaxJar integration works through Shopify's checkout — it intercepts the checkout flow to calculate taxes. Orders created via API bypass the checkout. Tax is not calculated. Orders are created with zero tax. Revenue accumulates, uncollected sales tax accumulates. Three years later, a state tax audit.

---

## How Shopify's tax calculation works (and when it doesn't)

Shopify calculates taxes automatically in **checkout flows** — both storefront and headless checkout. The calculation happens as part of the checkout object creation and update flow.

When you use `orderCreate` GraphQL mutation or the REST `POST /orders.json` endpoint, you are **bypassing checkout**. Shopify does not automatically calculate taxes on `orderCreate` unless you:

1. Set `taxesIncluded: true` (for inclusive tax — assumes you pre-calculated)
2. Include explicit `taxLines` in the order input
3. Use the checkout flow to create the order (go through `checkoutCreate` → `checkoutComplete`)

---

## Avalara/TaxJar integration architecture

Both Avalara and TaxJar integrate with Shopify via checkout webhooks and/or Shopify's tax service API. The integration fires:
- On `checkoutCreate` and `checkoutUpdate` events
- When Shopify makes a tax calculation request to the configured tax service

Orders created via `orderCreate` do not trigger these integrations. From Avalara/TaxJar's perspective, they never happened.

---

## Option 1: Create orders through checkout

The safest approach: use the checkout flow for all agent-created orders. This ensures all tax services, checkout extensions, and automatic discount rules fire correctly.

```typescript
// Create checkout instead of order directly
const checkout = await shopify.checkoutCreate({
  lineItems: items,
  shippingAddress: address,
  email: customer.email,
});

// Payment step (completes and creates the order)
const order = await shopify.checkoutCompleteWithCreditCard(checkout.id, {
  payment: paymentInput
});
```

The checkout flow is more complex but ensures tax compliance.

---

## Option 2: Calculate tax via Avalara/TaxJar before orderCreate

If you must use `orderCreate` directly, calculate taxes first:

```typescript
async function calculateTaxLines(
  items: LineItem[],
  shippingAddress: Address,
  origin: Address
): Promise<TaxLine[]> {
  // Call Avalara directly
  const transaction = await avalara.createTransaction({
    type: "SalesOrder",
    companyCode: process.env.AVALARA_COMPANY_CODE,
    date: new Date().toISOString().split("T")[0],
    customerCode: customerId,
    addresses: {
      shipFrom: origin,
      shipTo: shippingAddress,
    },
    lines: items.map(item => ({
      number: item.sku,
      quantity: item.quantity,
      amount: parseFloat(item.price) * item.quantity,
      taxCode: item.taxCode ?? "P0000000", // default: tangible goods
    }))
  });

  // Map Avalara response to Shopify taxLines format
  return transaction.lines.flatMap(line =>
    line.details.map(detail => ({
      title: detail.taxName,
      price: detail.tax.toFixed(2),
      rate: detail.rate,
    }))
  );
}
```

Then include the calculated tax lines in `orderCreate`.

---

## Economic nexus monitoring

Beyond individual order tax calculation, monitor for nexus threshold crossing. Most states have economic nexus thresholds (South Dakota: $100,000 or 200 transactions). Your agent may be creating orders at scale that crosses thresholds in states the merchant didn't previously have nexus in.

This requires reporting-level monitoring — typically handled by Avalara/TaxJar's nexus tracking features, not per-order. But your agent should be aware it may be creating compliance events at scale.

---

## MurtAPI's tax integration flag

MurtAPI's `check_mutation_safety` pre-flight check for `orderCreate` includes a tax validation step. If the order input has no tax lines and the shipping address is in a US state, it returns:

```json
{
  "warning": "Order has no tax lines and ships to a US address. Verify tax calculation is handled before creating."
}
```

This surfaces the gap before the order is created, not after three years of audit risk accumulates.

---

## Summary

- `orderCreate` bypasses Shopify's checkout flow — Avalara/TaxJar integrations don't fire
- Always include tax lines in agent-created orders — calculate via Avalara/TaxJar API before writing
- Prefer the checkout flow for agent-created orders; it ensures all tax services fire
- Monitor for economic nexus threshold crossings — agents creating orders at scale change nexus exposure
- Missing tax collection discovered in an audit includes back taxes + interest + penalties
