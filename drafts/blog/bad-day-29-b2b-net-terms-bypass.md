---
slug: bad-day-29-b2b-net-terms-bypass
title: "Bad Day #29: The B2B Net Terms Bypass"
description: "The agent processes a B2B order through the standard retail checkout. The customer has Net-30 payment terms. They're charged immediately instead. Finance team discovers it two weeks into the billing cycle."
date: 2025-04-30
tags: [shopify, b2b, net-terms, checkout, payment-terms]
---

# Bad Day #29: The B2B Net Terms Bypass

**What happens:** Your merchant has B2B customers with negotiated payment terms — Net-30, Net-60. Shopify Plus B2B handles this through the B2B company context and payment terms configuration. Your agent creates or processes orders for these customers using the standard retail flow — `orderCreate` without the B2B company context. Shopify treats it as a retail order and charges the customer's card immediately. The B2B customer expected to be invoiced. A contract is violated. Finance and sales both get an angry email.

---

## How Shopify B2B payment terms work

Shopify Plus B2B has a distinct order flow:

1. Customer is a member of a **Company** in Shopify
2. The Company has **payment terms** configured (Net-30, etc.)
3. B2B orders are created under the Company context
4. Payment is deferred to the terms period, not charged immediately

The key field: when creating or processing a B2B order, you must include the `companyContactProfileId` in the order context and the buyer's Company must have payment terms configured.

---

## Detecting B2B customers before processing

Before any order processing, check whether the customer is a B2B company member:

```graphql
query GetCustomerB2BContext($customerId: ID!) {
  customer(id: $customerId) {
    companyContactProfiles {
      company {
        id
        name
        paymentTermsTemplate {
          paymentTermsType  # NET_30, NET_60, etc.
          dueInDays
        }
      }
    }
  }
}
```

If `companyContactProfiles` is non-empty and the company has `paymentTermsTemplate` configured, this customer should be processed through the B2B flow, not retail.

---

## The B2B order creation flow

```graphql
mutation CreateB2BOrder($input: OrderCreateMandatoryFieldsInput!) {
  orderCreate(input: $input) {
    order {
      id
      paymentTerms {
        paymentTermsType
        dueAt
      }
    }
    userErrors { field message }
  }
}
```

The input must include:
```typescript
const orderInput = {
  // ... standard fields ...
  purchasingEntity: {
    purchasingCompany: {
      companyId: company.id,
      companyLocationId: companyLocation.id,
      companyContactId: companyContact.id,
    }
  },
  paymentTerms: {
    paymentTermsTemplateId: company.paymentTermsTemplate.id,
  }
};
```

Without `purchasingEntity`, Shopify creates a retail order regardless of the customer's B2B status.

---

## Draft orders for B2B quotes

B2B orders often require a quote-to-order flow (the customer reviews the draft before confirming). Use `draftOrderCreate` with the company context, then `draftOrderComplete` when the customer approves:

```typescript
const draft = await shopify.draftOrderCreate({
  input: {
    ...orderInput,
    purchasingEntity: { purchasingCompany: { ... } },
    paymentTerms: { paymentTermsTemplateId: terms.id },
  }
});

// Send quote to customer
await sendQuoteEmail(draft.invoiceUrl, customer.email);

// Customer approves → complete
await shopify.draftOrderComplete({ id: draft.id });
```

This flow maintains the B2B context throughout and defers payment per terms.

---

## The Shopify B2B API access requirement

B2B APIs require Shopify Plus. The `companyContactProfiles` field and `purchasingEntity` input are not available on standard Shopify plans. If your agent needs to handle B2B, verify the merchant is on Plus before attempting these calls — otherwise you'll get a 403 that's hard to diagnose.

---

## MurtAPI's B2B detection

MurtAPI's `check_mutation_safety` pre-flight check includes B2B customer detection. Before any `orderCreate` call, it checks whether the customer is a B2B company member with payment terms. If yes, it returns a warning:

```json
{
  "safe": false,
  "reason": "Customer is a B2B company member with Net-30 terms. Use purchasingEntity context or the order will be charged immediately."
}
```

---

## Summary

- B2B customers with Net-30/60 terms must be processed through the B2B company context
- Check `companyContactProfiles` before any order processing for known B2B customers
- Include `purchasingEntity` and `paymentTerms` in `orderCreate` for B2B orders
- Use `draftOrderCreate` for quote-to-order flows
- B2B API requires Shopify Plus — verify the plan before attempting company context calls
