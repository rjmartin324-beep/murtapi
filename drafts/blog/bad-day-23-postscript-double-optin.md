---
slug: bad-day-23-postscript-double-optin
title: "Bad Day #23: The Postscript Double Opt-In Bypass"
description: "The agent enrolls a customer in SMS marketing. The customer never confirms. The agent sends anyway. TCPA compliance risk. One text message to an unconfirmed number can cost $500–$1,500 per violation."
date: 2025-04-24
tags: [postscript, sms, tcpa, compliance, opt-in]
---

# Bad Day #23: The Postscript Double Opt-In Bypass

**What happens:** Your agent adds a customer to a Postscript SMS list after they place an order. The API call succeeds. The customer is added to the list. Postscript sends a confirmation text asking them to reply Y to confirm. The customer ignores it.

Three days later, your agent triggers a shipping update SMS for the customer. Postscript may send it — depending on your account settings — because the customer is in the list, even without confirmed opt-in. The customer never agreed to receive marketing texts. You just violated the TCPA.

---

## What the TCPA actually requires

The Telephone Consumer Protection Act (US) requires:
- **Express written consent** before sending marketing SMS
- For double opt-in: confirmed consent means the subscriber replied Y (or equivalent) to the confirmation message
- Violations: $500 per message for negligent violations; $1,500 per message for willful violations

A 1,000-message campaign to subscribers who never confirmed opt-in = $500K-$1.5M in potential liability. This is not theoretical — brands have been sued.

---

## The Postscript subscriber status states

Postscript subscribers have a `status` field. Before sending any marketing message, verify the status:

```typescript
const subscriber = await postscript.subscribers.get({ phone: customerPhone });

// Statuses to check:
// "subscribed" → confirmed opt-in, safe to send
// "pending" → double opt-in sent, not yet confirmed — DO NOT SEND
// "unsubscribed" → opted out — DO NOT SEND
// "never_subscribed" → was added but never subscribed — DO NOT SEND
// "cleaned" → invalid/bounced number — DO NOT SEND

if (subscriber.status !== "subscribed") {
  return; // do not send
}
```

---

## The enrollment flow for agent-driven signups

When your agent enrolls a customer via API (not through the Postscript storefront widget), it must:

1. Add the subscriber with `send_welcome_message: true` (triggers the double opt-in text)
2. Store the subscriber's phone and enrollment timestamp
3. **Not** send any messages until status is `subscribed`
4. Check status before any automated send

```typescript
async function enrollCustomerInSMS(customer: ShopifyCustomer, shopDomain: string) {
  // Enroll and trigger double opt-in text
  await postscript.subscribers.create({
    phone: customer.phone,
    shop_id: await getPostscriptShopId(shopDomain),
    send_welcome_message: true,  // sends the "Reply Y to subscribe" confirmation
    keyword: "SIGNUP",
  });

  // Store enrollment status for later verification
  await db.smsEnrollments.upsert({
    phone: customer.phone,
    status: "pending",
    enrolledAt: new Date(),
  });

  // Do NOT queue any immediate SMS sends
  // Only send after status transitions to "subscribed"
}
```

---

## The Postscript webhook for confirmed opt-in

Postscript fires a webhook when a subscriber confirms opt-in. Listen for it:

```typescript
// POST /webhooks/postscript/subscriber-subscribed
app.post("/webhooks/postscript/subscriber-subscribed", (req, res) => {
  const { subscriber } = req.body;
  if (subscriber.status === "subscribed") {
    // Now safe to add to automated flows
    await activateSMSFlows(subscriber.phone);
    await db.smsEnrollments.update({
      phone: subscriber.phone,
      status: "confirmed",
      confirmedAt: new Date(),
    });
  }
  res.sendStatus(200);
});
```

Never trigger SMS automations until this webhook fires. Not on order creation, not on shipping, not on anything — until `subscribed` is confirmed.

---

## Transactional vs marketing messages

TCPA treats transactional messages (order confirmations, shipping updates that the customer explicitly requested) differently from marketing messages. Transactional messages to customers who provided their phone number at checkout have a stronger compliance basis.

However: "shipping update" framed as an upsell, "your order shipped + here's a discount for your next order" is marketing, not transactional. Agents often add promotional content to transactional messages. That converts the message to marketing and requires full consent.

Keep transactional messages purely transactional.

---

## Summary

- Only send SMS to subscribers with `status: "subscribed"` — never to `pending`
- Use Postscript's double opt-in flow (send_welcome_message: true) for agent-driven enrollments
- Listen for the confirmed opt-in webhook before activating any automated flows
- Keep transactional messages purely transactional — no upsells that convert them to marketing
- TCPA violations are $500–$1,500 per message — this is existential risk for high-volume agents
