# Acceptance Test Checklist

1. **Auth & Isolation:** Unauthenticated `/api/checkins/[id]/photos` returns `401`; cross-tenant IDs return `404`.
2. **Settlement Math:** Fuel deficit is measured from `contract.outgoingFuelPercent` (never assumed 100%); `returnMeterHours < outgoingMeterHours` returns `400`.
3. **Private Photos:** Photos are served via short-lived HMAC-signed `/api/media` URLs with `Cache-Control: private, no-store`.
4. **Customer Sign-Off & Immutability:** `/sign/[token]` records one decision and locks `return_check_ins`; `/api/checkins/[id]/verify` confirms `verified: true`.
