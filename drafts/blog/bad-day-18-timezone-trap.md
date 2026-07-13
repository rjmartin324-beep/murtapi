---
slug: bad-day-18-timezone-trap
title: "Bad Day #18: The Timezone Trap"
description: "The agent schedules a Klaviyo campaign for '9am Tuesday'. It sends at 2am. The agent assumed the server's timezone. Klaviyo assumed UTC. Customers got a marketing email at 2am local time."
date: 2025-04-19
tags: [timezone, klaviyo, scheduling, datetime, utc]
---

# Bad Day #18: The Timezone Trap

**What happens:** Your agent is told to send a Klaviyo campaign "Tuesday morning at 9am." It constructs a timestamp: `2025-04-15T09:00:00`. Klaviyo treats all timestamps as UTC. Your customers are in the US East Coast — UTC-5. They receive the email at 4am. Eastern Europe customers receive it at noon. Nobody intended either of those send times.

---

## The four places timezone context can go wrong

**1. The agent doesn't know the store's timezone**

Shopify stores have a configured timezone (`/api/graphql` → `shop { ianaTimezone }`). If the agent isn't fetching this when interpreting "send at 9am," it's guessing. The store's timezone is the baseline for what "9am" means.

**2. The agent constructs naive timestamps**

A naive timestamp like `2025-04-15T09:00:00` has no timezone information. Different APIs interpret this differently — Klaviyo as UTC, some internal systems as server-local time. Always construct aware timestamps:

```typescript
// Wrong: naive timestamp
const sendAt = "2025-04-15T09:00:00";

// Right: store timezone converted to UTC ISO
const storeTimezone = "America/New_York";
const sendAt = DateTime.fromISO("2025-04-15T09:00:00", { zone: storeTimezone })
  .toUTC()
  .toISO();
// → "2025-04-15T14:00:00.000Z"
```

**3. Klaviyo's timezone handling is inconsistent**

Klaviyo has per-account timezone settings. Some Klaviyo API endpoints use the account timezone; others use UTC; others accept a timezone parameter. Check per-endpoint documentation carefully.

For campaign scheduling specifically: `scheduled_at` in the Campaigns API accepts an ISO 8601 datetime. Klaviyo converts it to the account's timezone for display, but stores and processes it in UTC. Pass UTC.

**4. Daylight saving time boundaries**

"Send every Tuesday at 9am" is a recurring schedule. On the DST transition weekend, "9am Eastern" is UTC-4, not UTC-5. A cron job or recurring schedule calculated in UTC will drift by one hour on those two Sundays each year unless it's explicitly DST-aware.

---

## The right pattern: always work in UTC internally, convert at display

```typescript
import { DateTime } from "luxon";

async function scheduleKlaviyoCampaign(
  campaignId: string,
  sendTimeLocal: string,  // e.g. "2025-04-15T09:00:00"
  storeTimezone: string   // e.g. "America/New_York" from Shopify shop.ianaTimezone
) {
  // Convert to UTC for the API call
  const sendAtUtc = DateTime.fromISO(sendTimeLocal, { zone: storeTimezone })
    .toUTC()
    .toISO();

  if (!sendAtUtc) {
    throw new Error(`Invalid datetime: ${sendTimeLocal} in zone ${storeTimezone}`);
  }

  return await klaviyo.campaigns.scheduleMessageSend({
    type: "campaign-message-send-job",
    attributes: { scheduledAt: sendAtUtc }
  });
}
```

---

## Getting the store timezone from Shopify

```graphql
query GetStoreTimezone {
  shop {
    ianaTimezone  # e.g. "America/New_York"
    timezoneAbbreviation  # e.g. "EST"
    timezoneOffset  # e.g. "-5:00"
  }
}
```

Cache this per store. It changes rarely (only when a merchant manually changes their store timezone).

---

## Agent prompt design

If you're using an LLM to interpret "send Tuesday at 9am" from natural language, always inject the store timezone into the system prompt:

```
Store timezone: America/New_York (UTC-5, currently EDT UTC-4 due to DST)
Current time (store local): 2025-04-14T15:32:00-04:00

When the user says "9am Tuesday", interpret this as 9:00 AM in the store's timezone.
Always output scheduled_at as a UTC ISO 8601 string.
```

Without this context, the LLM may interpret "9am" as UTC, server local, or simply pass through the naive string.

---

## Summary

- Always fetch the store's IANA timezone (`shop.ianaTimezone`) before scheduling
- Construct timezone-aware timestamps, not naive ones
- Convert to UTC before passing to APIs (Klaviyo, Stripe, etc.)
- Use DST-aware libraries (Luxon, date-fns-tz) for recurring schedules
- Inject timezone context into agent system prompts for natural language time parsing
