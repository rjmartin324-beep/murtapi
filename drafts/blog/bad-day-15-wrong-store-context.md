---
slug: bad-day-15-wrong-store-context
title: "Bad Day #15: The Wrong Store Context"
description: "A multi-store agent sends a Klaviyo campaign to the wrong store's customer list. Customers from Store A get emails about Store B's sale. Unsubscribes spike."
date: 2025-04-16
tags: [multi-store, context, klaviyo, shopify, isolation]
---

# Bad Day #15: The Wrong Store Context

**What happens:** Your agent manages multiple Shopify stores. It fetches customer data for Store A, then — because of a context bug or missing store ID in the API call — sends a Klaviyo campaign using Store B's list ID. Store B's 40,000 customers get an email about Store A's summer sale.

Unsubscribes. Brand confusion. Potential CAN-SPAM issues if the stores are different legal entities.

---

## How multi-store context gets mixed

The most common causes:

**1. Shared Klaviyo API key with no list scoping**
Klaviyo allows one API key per account. If two stores share a Klaviyo account (common in holding-company setups), the agent has access to all lists across stores. Without explicit list ID validation, sending to the wrong list is one variable bug away.

**2. Cached credentials**
Agent fetches Store A's credentials at session start, caches them in memory. Handles a Store B request later in the same session. The credential cache doesn't get updated. Store B's request runs with Store A's tokens.

**3. Background task scheduling**
Agent schedules a Klaviyo send for Store A. The task runs in a worker process that doesn't carry the store context from the scheduling context. Worker uses the "current" store — which is whatever store is set as default.

---

## The store context pattern

Every multi-store agent call must carry an explicit store context. Not "the current store" or "the default store" — a specific, validated store ID:

```typescript
interface AgentRequest {
  storeId: string;       // e.g. "my-store.myshopify.com"
  agentAction: string;
  payload: unknown;
}

async function handleAgentRequest(request: AgentRequest) {
  // Resolve credentials fresh per request, never from cache
  const credentials = await credentialVault.getForStore(request.storeId);

  // Validate the Klaviyo list ID belongs to this store
  await validateListOwnership(credentials.klaviyoKey, payload.listId, request.storeId);

  // Only then execute
  await sendKlaviyoCampaign(credentials.klaviyoKey, payload);
}
```

The store ID must flow through every function in the call chain. Not as a global. Not as an implicit "current store." Explicitly.

---

## Validating cross-service ownership

When your agent uses a Klaviyo list ID from a Shopify customer segment (or any cross-service reference), validate ownership before use:

```typescript
async function validateListOwnership(klaviyoKey: string, listId: string, expectedStoreTag: string) {
  const list = await klaviyo.lists.get(listId);
  const storeTag = list.data.attributes.tags?.find(t => t.startsWith("store:"));
  if (!storeTag || storeTag !== `store:${expectedStoreTag}`) {
    throw new Error(`List ${listId} does not belong to store ${expectedStoreTag}`);
  }
}
```

This requires a naming convention (list tags include store ID). Establish this convention upfront — retrofitting it into thousands of existing lists is painful.

---

## The credential vault isolation pattern

MurtAPI's credential vault is scoped per store. When an agent makes a request, it must pass a `shopDomain` header. The vault returns credentials for that specific domain. There is no "default" credential — every request is explicitly scoped.

This eliminates the cached credential problem: if the agent doesn't pass a store domain, the request is rejected before any API call is made.

---

## Background task context

For scheduled or async tasks, embed the store context in the task payload at scheduling time, not at execution time:

```typescript
// At scheduling time (has store context):
await queue.add("send-klaviyo-campaign", {
  storeId: "my-store.myshopify.com",  // <-- embed now
  listId: "LIST_123",
  templateId: "TMPL_456",
});

// At execution time (no implicit context):
queue.process("send-klaviyo-campaign", async (job) => {
  const { storeId, listId, templateId } = job.data;
  // Use storeId to fetch credentials fresh — never rely on ambient context
  const credentials = await credentialVault.getForStore(storeId);
  await sendCampaign(credentials, listId, templateId);
});
```

---

## Summary

- Multi-store agents must carry explicit store context on every call
- Never use cached or "current" store credentials — resolve per request
- Validate cross-service resource ownership (Klaviyo list → store) before executing
- Embed store context in async job payloads at scheduling time
- Use a credential vault that enforces store scoping at the infrastructure level
