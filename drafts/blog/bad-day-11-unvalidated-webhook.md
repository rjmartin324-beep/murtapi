---
slug: bad-day-11-unvalidated-webhook
title: "Bad Day #11: The Unvalidated Webhook"
description: "An AI agent that processes webhooks without HMAC validation is an open door. Anyone can send a fake webhook and trigger refunds, fulfillments, or order cancellations."
date: 2025-04-12
tags: [webhooks, security, shopify, hmac]
---

# Bad Day #11: The Unvalidated Webhook

**What happens:** Your AI agent receives a webhook, parses the body, and acts on it — without ever checking whether it actually came from Shopify.

**The attack:** A bad actor sends a POST to your webhook endpoint with a fabricated `orders/refunded` payload. Your agent processes it. A real refund is issued to a real customer (or an attacker's Stripe account). No exploit kit needed — just a curl command.

---

## Why agents skip HMAC validation

HMAC validation requires reading a header (`X-Shopify-Hmac-Sha256`), hashing the raw request body with your webhook secret, and comparing. It's four lines of code. Agents skip it because:

1. They're tested with known-good payloads in development
2. The validation step isn't part of the "interesting" business logic
3. When moving fast, security steps get deferred

---

## What correct HMAC validation looks like

```typescript
import crypto from "crypto";

function validateShopifyWebhook(
  rawBody: Buffer,
  hmacHeader: string,
  secret: string
): boolean {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("base64");
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(hmacHeader));
}

// In your webhook handler:
app.post("/webhook/orders/paid", express.raw({ type: "*/*" }), (req, res) => {
  const hmac = req.headers["x-shopify-hmac-sha256"] as string;
  if (!validateShopifyWebhook(req.body, hmac, process.env.SHOPIFY_WEBHOOK_SECRET!)) {
    return res.status(401).json({ error: "Invalid signature" });
  }
  // only now parse and act on the payload
  const payload = JSON.parse(req.body.toString());
  // ...
});
```

Note the use of `crypto.timingSafeEqual` instead of `===`. Timing attacks on string comparison are a real vector when comparing HMACs.

Also note `express.raw()` — you must validate the **raw** body bytes, not the parsed JSON. If you let Express parse the JSON first, the HMAC check will fail even on legitimate webhooks.

---

## What MurtAPI does

Every webhook received at MurtAPI's `/webhook/receive/:api` endpoint is HMAC validated before anything else happens. If the signature doesn't match, the request is rejected with 401 and your agent never sees it. Spoofed events don't reach your business logic.

---

## The broader principle

Webhook endpoints are public internet endpoints with no authentication. Treat them like any other untrusted input. Validate the signature. Parse the body only after validation passes. Return 200 on valid events — even on duplicates — to prevent the sender from retrying into your validation logic.

---

## Summary

- Every Shopify webhook includes `X-Shopify-Hmac-Sha256` — always check it
- Validate raw body bytes, not parsed JSON
- Use `timingSafeEqual` for constant-time comparison
- Reject invalid signatures before any payload parsing
- Handle this at the infrastructure layer so no individual agent endpoint can skip it
