# Security Specification: SMART MEAL ANALYZER

## Data Invariants

1. Every `/users/{userId}` document belongs exclusively to the authenticated Firebase UID matching `{userId}`.
2. `uid` inside the document payload MUST match `request.auth.uid`.
3. `provider` MUST be one of `'google'`, `'password'`, or `'anonymous'`, and `isGuest` MUST be a boolean.
4. `createdAt` and `lastLoginAt` MUST equal `request.time` on creation, and `createdAt` / `uid` remain immutable on update.
5. No user may read, list, update, or delete another user's `/users/{userId}` profile document.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)

1. Unauthenticated `get` on `/users/user123`.
2. Unauthenticated `create` on `/users/user123`.
3. Cross-user `get` by `userB` on `/users/userA`.
4. Collection-wide `list` on `/users` by an authenticated user.
5. `create` on `/users/userA` where payload `uid` is `'userB'` (identity spoofing).
6. `create` on `/users/userA` containing an extra undeclared field `isAdmin: true` (shadow field injection).
7. `create` on `/users/userA` with `displayName` exceeding 100 characters (resource poisoning).
8. `create` on `/users/userA` with `provider: 'admin'` (invalid enum).
9. `create` on `/users/userA` with client-spoofed `createdAt` timestamp instead of `request.time`.
10. `update` on `/users/userA` attempting to change `uid` or `createdAt` (immutable field mutation).
11. `update` on `/users/userA` with invalid type `isGuest: "false"` (value poisoning).
12. `create` with invalid path ID `/users/bad$id!` (path variable injection).
