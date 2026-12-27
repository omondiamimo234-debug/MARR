# Security Specification — Kenya Christian Marriage Book

## 1. Data Invariants
1. Every `ChurchBook` document at `/books/{ownerId}` belongs exclusively to `ownerId == request.auth.uid` (verified email required for writes) or the bootstrapped admin.
2. Every `MarriageRecord` document at `/books/{ownerId}/records/{recordId}` cannot be read or written unless its parent `/books/{ownerId}` exists and `ownerId` matches `request.auth.uid` (or admin).
3. `ownerId`, `slotNumber`, and `createdAt` are immutable after document creation.
4. `createdAt` and `updatedAt` must strictly equal `request.time` (no client-forged timestamps).
5. All string fields enforce explicit `.size()` bounds matching `firebase-blueprint.json` to prevent resource exhaustion attacks.
6. Document IDs (`ownerId`, `recordId`, `uid`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
7. Because marriage records contain sensitive personal data (full names, residences, parents, occupations, officer contact details), no blanket signed-in reads or list queries are allowed.
8. Admin access strictly requires `request.auth.token.email_verified == true` or existence in `/admins/{uid}`; `/admins` cannot be written by clients.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/books/user123/records/slot_01` -> DENIED
2. Cross-tenant write: User B creating `/books/userA/records/slot_01` with `ownerId: "userA"` -> DENIED
3. Owner spoofing: User A creating `/books/userA` with `ownerId: "userB"` -> DENIED
4. Shadow field injection: Creating `/books/userA` with extra key `isAdmin: true` -> DENIED
5. Unverified email spoof: Token with admin email but `email_verified: false` -> DENIED
6. Slot number mutation: Updating `/books/userA/records/slot_01` to change `slotNumber` from `1` to `99` -> DENIED
7. Invalid status enum: Updating `status` to `"officially_registered"` -> DENIED
8. Forged timestamp: Setting `createdAt` or `updatedAt` to a client past/future date -> DENIED
9. Oversized string DoS: Sending `notes` with 10,000 characters (exceeds maxLength 500) -> DENIED
10. ID poisoning: Targeting `/books/userA/records/slot_01;drop;...` (invalid regex) -> DENIED
11. Orphaned record create: Writing `/books/userA/records/slot_01` before `/books/userA` exists -> DENIED
12. Privilege escalation: Client attempting to write `/admins/{myUid}` -> DENIED

## 3. Verification Matrix
All 12 payloads are blocked by `firestore.rules` via default-deny catch-all, strict `hasAll`/`hasOnly`, `affectedKeys().hasOnly(...)`, `isValidId()`, `isValidChurchBook()`, `isValidMarriageRecord()`, `request.time`, and Master Gate parent `exists()`.
