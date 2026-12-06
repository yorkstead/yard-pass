# 002 Plan

Phases (each is its own PR after Brandon approves the spec):
A. Foundations: migrations tooling and env validation (R6), settlement module with tests (R4 calc only).
B. Money and time migration: cents columns, timestamptz, backfill, rollback.
C. Auth, memberships, scoped data layer (R1, R2). ADR first.
D. Photo storage rework (R3).
E. Audit events, immutability, verify endpoint (R5).
F. Delivery pack and importer/export scripts (R7), dry run on a throwaway Vercel/Neon/R2.

Order matters: A then B before C, since C touches every route. Keep demo working through all phases (hosted_demo mode from spec 001).
Risks: auth provider integration with Next 15 App Router; lossless numeric to cents conversion on the existing demo DB (demo DB is disposable, client DBs start clean); presigned URL caching on the offline queue.
