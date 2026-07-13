---
slug: bad-day-12-pii-bleed
title: "Bad Day #12: The PII Bleed"
description: "AI agents send customer data to LLMs to do their jobs. Without masking, every customer name, email, address, and credit card last four gets logged in an AI provider's infrastructure."
date: 2025-04-13
tags: [privacy, pii, gdpr, ccpa, compliance]
---

# Bad Day #12: The PII Bleed

**What happens:** Your agent needs to help a customer. It fetches their Shopify order — name, email, shipping address, order details — and passes it directly to GPT-4 or Claude as context. The model responds. All that PII is now in OpenAI's (or Anthropic's) logs, in your prompt history, in your API call traces.

**The compliance risk:** GDPR Article 28 requires a Data Processing Agreement (DPA) with any third party you send EU customer data to. CCPA has similar requirements for California residents. SOC 2 audits ask about data residency. Sending unmasked PII to an AI provider without a DPA and explicit handling documentation is a violation.

---

## What gets sent without masking

A typical order context block looks like:

```
Customer: Jane Smith
Email: jane.smith@gmail.com
Shipping: 423 Maple St, Portland OR 97201
Order: #5123 — 2x Blue Sneakers Size 9 — $124.00
Payment: Visa ending 4242
Notes: "Leave at door, allergic to dogs"
```

Every field here is PII or PCI-adjacent. The AI doesn't need most of it to answer "what's the status of my order."

---

## What agents actually need

The agent usually needs:
- Order ID (opaque reference, not PII)
- Order status and fulfillment state
- High-level product description (not SKU-level)
- Estimated delivery window

It rarely needs:
- Full name (reference ID is sufficient for context)
- Email address (agent already knows which conversation this is)
- Full shipping address (city + state is usually enough)
- Payment method details

---

## The masking approach

Before passing context to an LLM, transform PII fields:

```typescript
function maskOrderContext(order: ShopifyOrder): SafeOrderContext {
  return {
    orderId: order.id,
    status: order.fulfillmentStatus,
    items: order.lineItems.map(item => ({
      title: item.title,
      quantity: item.quantity,
    })),
    shippingCity: order.shippingAddress?.city,
    shippingState: order.shippingAddress?.province,
    estimatedDelivery: order.estimatedDeliveryAt,
    // Fields NOT included:
    // customerEmail, customerName, fullAddress, paymentMethod
  };
}
```

If the agent genuinely needs to reference the customer by name, use first name only. If it needs to confirm shipping details with the customer, have it ask — don't preload the full address.

---

## MurtAPI's PII masking layer

MurtAPI's response filter strips configurable PII fields from API responses before they reach your agent. You define which fields to mask per API:

```json
{
  "shopify": {
    "mask_fields": ["email", "phone", "shippingAddress.address1", "shippingAddress.zip"]
  }
}
```

The fields are replaced with `[MASKED]` tokens in the response. Your agent works with the masked data. The raw PII stays in MurtAPI's encrypted vault — your LLM provider never sees it.

---

## The model memory problem

Beyond the immediate request, LLMs with memory features (vector stores, conversation history) may retain PII across sessions. If your agent has persistent memory, PII from one customer session can appear in another's context. Mask before storage, not just before inference.

---

## Summary

- AI agents routinely send more PII than they need to LLM providers
- Check your DPAs — are you covered for this data transfer?
- Mask fields to minimum necessary before LLM calls
- Strip PII from vector stores and conversation memory
- Handle masking at the infrastructure layer so individual agents can't accidentally bypass it
