# Legacy inventory (candidates for ARCHIVE)

This file tracks routes/APIs that appear to be legacy or out of current product scope.

Rule: **do not delete** unless we have verified evidence of non-usage (grep imports, grep fetch calls, and no navigation).

## UI routes (pages)

- `/admin/users`
- `/test-map`
- `/behind/years` and `/behind/years/[year]`
- `/panel/orders` (will be reabsorbed as a section inside `/panel`)

## APIs

- `/api/bookings/create`
- `/api/bookings/check`
- `/api/travelers`
- `/api/tour-order`
- `/api/call-bookings`
- `/api/tours/madrid-lisbon/itinerary`
- `/api/admin/user-profiles`

## Diagnostics

- `/api/diagnostic` and client diagnostic script injection
