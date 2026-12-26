# Security Specification — شحال بقى؟ (Chhal Bqa?)

## 1. Data Invariants
1. Every document lives strictly under `/users/{userId}` where `userId == request.auth.uid` and `request.auth.token.email_verified == true`.
2. Zero PII (no email, phone, or address) is persisted in Firestore; auth profile stays inside Firebase Auth client memory only.
3. Every subcollection document (`expenses`, `credits`) requires the parent `/users/{userId}` document to exist with `ownerId == request.auth.uid` (Master Gate on `create`/`update`/`delete`).
4. `ownerId` and `createdAt` are immutable; `createdAt` and `updatedAt` must equal `request.time`.
5. All document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
6. All strings have strict `.size()` bounds and `date` matches `^\d{4}-\d{2}-\d{2}$`.
7. Expenses require `amount > 0 && amount <= 100000000`; budgets require `budget >= 0 && budget <= 100000000`; credit `type` must be `'to_me'` or `'i_owe'`.
8. Shadow fields are blocked via `hasAll` + `hasOnly` on `create` and `affectedKeys().hasOnly(...)` on `update`.
9. `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-user budget read**: User B attempts `get /users/userA`. Expected: `PERMISSION_DENIED`.
2. **Unverified email write**: Signed-in user with `email_verified: false` attempts `create /users/userA`. Expected: `PERMISSION_DENIED`.
3. **Owner spoofing on budget**: User A sends `{ ownerId: "userB", budget: 3000, createdAt: serverTime, updatedAt: serverTime }`. Expected: `PERMISSION_DENIED`.
4. **Shadow field on budget create**: User A sends `{ ownerId: "userA", budget: 3000, createdAt: serverTime, updatedAt: serverTime, isAdmin: true }`. Expected: `PERMISSION_DENIED`.
5. **Immutable `createdAt` tampering**: User A updates `/users/userA` altering `createdAt`. Expected: `PERMISSION_DENIED`.
6. **Negative budget**: User A sends `{ budget: -500 }`. Expected: `PERMISSION_DENIED`.
7. **Orphaned expense without parent**: User A writes `/users/userA/expenses/exp1` before `/users/userA` exists. Expected: `PERMISSION_DENIED`.
8. **Invalid expense ID**: User A writes `/users/userA/expenses/bad!id$with%chars`. Expected: `PERMISSION_DENIED`.
9. **Oversized note poisoning**: User A creates expense with `note` length > 80 characters. Expected: `PERMISSION_DENIED`.
10. **Invalid credit `type` enum**: User A creates credit with `type: "admin_override"`. Expected: `PERMISSION_DENIED`.
11. **Forged client timestamp**: User A creates expense with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Zero/negative expense amount**: User A creates expense with `amount: 0` or `amount: -25`. Expected: `PERMISSION_DENIED`.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked by `isOwner(userId)` + `incoming().ownerId == request.auth.uid` + `ownerId` immutability on update.
- **Shadow Update / Value Poisoning**: Blocked by `isValidUserBudget` / `isValidExpense` / `isValidCredit` wrapping every `create` and `update`, combined with `hasAll`/`hasOnly` and `affectedKeys().hasOnly(...)`.
- **Email Spoofing**: Every rule checks `request.auth.token.email_verified == true`.
- **Query Trust / Blanket Read**: Default catch-all denies everything; `allow list` checks `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
- **Resource Poisoning**: `isValidId()` guards every single-doc operation; all strings, numbers, and enums are bounded.
