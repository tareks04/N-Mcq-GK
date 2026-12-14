# Firestore Security Specification

## 1. Data Invariants
1. Global default-deny: any path not explicitly matched is denied for both read and write.
2. Identity ownership: `/users/{userId}` and `/users/{userId}/progress/{progressDocId}` are strictly private to `request.auth.uid == userId`. No blanket `isSignedIn()` reads or collection `list` queries are allowed.
3. Master gate: `/users/{userId}/progress/{progressDocId}` requires parent `/users/{userId}` to exist and match `ownerId == request.auth.uid`, and `progressDocId == 'current'`.
4. Immutable ownership and timestamps: `ownerId` and `createdAt` cannot be modified after creation; `createdAt == request.time` on create and `updatedAt == request.time` on every write.
5. Bounded payloads: all strings have explicit `.size()` bounds, all arrays (`mistakeIds`, `bookmarkIds`, `attempts`) and maps (`questionStats`, `mistakeStreaks`, `studyActivityByDate`) enforce explicit `.size()` caps and key allowlists (`hasAll`/`hasOnly`, `affectedKeys().hasOnly()`).

## 2. Adversarial Payloads Blocked ("Dirty Dozen")
1. Unauthenticated read/write to `/users/uid1`.
2. Cross-user `get` or `update` to `/users/otherUid` or `/users/otherUid/progress/current`.
3. Collection `list` scraping on `/users` or `/users/uid1/progress`.
4. Path ID poisoning (`userId` > 128 chars or containing invalid symbols).
5. Ownership spoofing (`ownerId != request.auth.uid` on create or update).
6. Shadow / ghost fields (`isAdmin: true`, `role: 'admin'`) added alongside valid fields.
7. Client-forged timestamps (`createdAt` or `updatedAt` != `request.time`).
8. Unbounded array DoS (`mistakeIds` or `bookmarkIds` > 900 items, `attempts` > 60 items).
9. First-element type poisoning (`mistakeIds: [123]` instead of strings).
10. Arbitrary subcollection doc IDs (`/users/uid1/progress/evil_doc` instead of `'current'`).
11. Oversized strings (`phoneLabel` > 32 chars or `displayName` > 80 chars).
12. Mutating immutable `ownerId` or `createdAt` on `/users/uid1` update.
