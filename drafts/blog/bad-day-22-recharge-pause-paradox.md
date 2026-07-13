---
slug: bad-day-22-recharge-pause-paradox
title: "Bad Day #22: The Recharge Pause Paradox"
description: "The agent pauses a subscription. The customer reactivates it. The agent sees the 'subscription active' event, thinks something went wrong, and pauses it again. Infinite toggle. Customer is furious."
date: 2025-04-23
tags: [recharge, subscriptions, webhooks, state-machine, idempotency]
---

# Bad Day #22: The Recharge Pause Paradox

**What happens:** A customer's payment fails. Your agent pauses their Recharge subscription and sends a recovery email. The customer updates their payment method and reactivates the subscription from their portal. Recharge fires a `subscription/activated` webhook. Your agent receives it — but its logic reads "subscription is active, but payment failed → pause subscription." It pauses again. Recharge fires `subscription/paused`. Your agent's loop detector doesn't catch it because the pause and activation are different event types. The customer calls support.

---

## The state machine problem

Subscriptions are state machines. The valid transitions are:

```
active → paused → active → cancelled
```

An agent that reacts to individual events without tracking intent can create illegal loops:

```
[Agent] Pause on payment failure
[Customer] Reactivate
[Agent] See active state → re-evaluate → re-pause (because payment still has history)
[Customer] Reactivate again
...
```

The agent's trigger condition ("subscription active + payment failed in last 30 days") is satisfied after the customer reactivates, because the payment history doesn't clear immediately.

---

## The core fix: track agent intent, not just current state

The agent needs to distinguish between:
1. **Customer-initiated state**: customer paused, reactivated, or cancelled
2. **Agent-initiated state**: agent paused for payment failure recovery

When the agent pauses a subscription, it must record that it did so and why. When it later evaluates the subscription's state, it must check whether the current state was set by the agent or by the customer.

```typescript
interface AgentAction {
  subscriptionId: string;
  action: "pause" | "resume" | "cancel";
  reason: string;
  timestamp: Date;
  agentVersion: string;
}

async function handleSubscriptionActivated(subscription: RechargeSubscription) {
  // Was this subscription paused by the agent (payment recovery)?
  const agentPause = await agentActionLog.getLast({
    subscriptionId: subscription.id,
    action: "pause",
    reason: "payment_failure_recovery",
  });

  if (agentPause) {
    // Customer reactivated after agent paused — this is intentional customer action
    // Clear the agent's pause intent; don't re-pause
    await agentActionLog.clear({ subscriptionId: subscription.id, action: "pause" });
    return; // respect customer's reactivation
  }

  // No agent-initiated pause on record — evaluate normally
  await evaluateSubscriptionHealth(subscription);
}
```

---

## Recharge webhook ordering

Recharge webhooks can arrive out of order. A `subscription/activated` event might arrive before the `customer/payment_method_updated` event that triggered the reactivation. If you're using payment method state to decide whether to re-pause, the payment method update may not have landed yet.

Add a brief delay before re-evaluating after any subscription state change:

```typescript
async function handleSubscriptionActivated(subscription: RechargeSubscription) {
  // Schedule re-evaluation in 30 seconds, not immediately
  // This allows related events (payment_method_updated) to arrive first
  await queue.add(
    "evaluate-subscription",
    { subscriptionId: subscription.id },
    { delay: 30000 }
  );
}
```

---

## The customer-wins rule

For subscription state conflicts between agent and customer intent, the customer's action should always win. If a customer explicitly reactivates a subscription that the agent paused, the agent should:

1. Clear its pause intent
2. Not re-pause unless a *new* triggering condition occurs after the reactivation
3. Log that the customer overrode the agent's action

"New triggering condition" means a payment failure that occurs *after* the reactivation timestamp. Not the same payment failure that triggered the original pause.

---

## Loop detection for subscription events

Standard loop detection (same operation N times in 60 seconds) doesn't catch the pause/activate paradox because the two events are different types. Implement subscription-specific loop detection:

```typescript
const recentTransitions = await transitionLog.get({
  subscriptionId: subscription.id,
  withinMinutes: 60,
});

const agentPauseCount = recentTransitions.filter(
  t => t.actor === "agent" && t.action === "pause"
).length;

if (agentPauseCount >= 2) {
  // Agent has paused this subscription twice in the last hour
  // Something is wrong — alert ops and stop the loop
  await alertOps(`Subscription ${subscription.id} in pause loop`);
  return;
}
```

---

## Summary

- Subscriptions are state machines — track intent, not just current state
- Record when the agent initiates a state change and why
- When the customer overrides agent state, respect it — clear the agent's intent
- Add settling delays before re-evaluating subscription state after changes
- Implement subscription-specific loop detection (pause count over time window)
