# Maloxie Security Specification (Phase 0)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections belongs exclusively to the verified Firebase user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Subcollection documents (`weightLogs`, `measurementLogs`, `clothingSizes`, `wins`, `photoSets`, `private/profile`) cannot exist without an existing parent `/users/{userId}` workspace document (Master Gate).
3. PII (`email`, `displayName`, `photoURL`) is isolated inside `/users/{userId}/private/profile` and is never exposed in list queries or non-owner reads.
4. `ownerId` and `createdAt` are immutable once created, and `createdAt`/`updatedAt` must strictly equal `request.time`.
5. Every string field, measurement map, and document ID is strictly bounded in size and format to prevent oversized payloads and ID poisoning.

## 2. Adversarial "Dirty Dozen" Test Payloads
1. **Unauthenticated Write**: Create `/users/userA/weightLogs/w1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create `/users/userA/weightLogs/w1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Cross-User Identity Spoofing**: Authenticated as `userB`, create `/users/userA/weightLogs/w1` with `ownerId: "userB"` or `"userA"` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated as `userB`, read `/users/userA/private/profile` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: Create `WeightLog` with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
6. **ID Poisoning**: Create `WeightLog` at `/users/userA/weightLogs/invalid..id$$` or 300-char ID -> `PERMISSION_DENIED` (`isValidId()`).
7. **Orphaned Subcollection Write**: Create `WeightLog` before `/users/userA` parent document exists -> `PERMISSION_DENIED` (Master Gate `exists()`).
8. **Client Timestamp Forgery**: Create `WeightLog` with client-supplied `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
9. **Immutable Field Mutation**: Update `WeightLog` attempting to change `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
10. **Value Poisoning**: Update `WinNoteDoc` setting `pinned: "yes"` (wrong type) or `content` > 1000 chars -> `PERMISSION_DENIED`.
11. **Invalid Date Format**: Create `MeasurementLog` with `date: "2026/11/27"` instead of `YYYY-MM-DD` -> `PERMISSION_DENIED`.
12. **Unauthorized Collection Scrape**: Authenticated as `userB`, list `/users/userA/weightLogs` -> `PERMISSION_DENIED`.
