# Security Specification — Baby Shower de Antonella

## 1. Data Invariants
1. **Default Deny**: Every unmatched path in Firestore is denied for read and write.
2. **PII Isolation (Split Collection Strategy)**:
   - `/rsvps/{rsvpId}` stores guest phone numbers, dietary notes, and companion names. It is strictly **write-only** for unauthenticated public guests and **read/list/update/delete only** for the verified host admin (`email_verified == true` and bootstrapped host email `jorgepinilla2012@gmail.com`, or document in `/admins/{uid}`).
   - `/publicWishes/{wishId}` stores strictly non-PII display messages (`guestName`, `message`, `butterflyColor`, `createdAt`) for the public guestbook wall.
3. **Strict Schema Blueprints**:
   - Every write enforces exact required and allowed keys (`hasAll` + `hasOnly`), preventing shadow fields.
   - Every string field enforces `minLength` / `maxLength` matching `firebase-blueprint.json`.
   - Every document ID path variable enforces `isValidId(id)` (`<= 128` chars, `^[a-zA-Z0-9_-]+$`).
4. **Temporal Integrity**:
   - `createdAt` on create and `updatedAt` on write must equal `request.time`.
5. **Immutable Admin Registry**:
   - `/admins/{adminId}` is read-only for the matching authenticated user and completely forbidden for client writes.
6. **Settings Protection**:
   - `/settings/invitation` is publicly readable (`get`) for the invitation card, and writable strictly by verified host admin.

## 2. The "Dirty Dozen" Attack Payloads
1. **PII Scraping Attack**: Unauthenticated or non-admin user attempts `list` or `get` on `/rsvps`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection (RSVP)**: Guest submits RSVP with extra field `{ isAdmin: true }`. -> `PERMISSION_DENIED`.
3. **Value Poisoning (Guest Count)**: Guest submits `{ attending: "yes", guestCount: 999 }`. -> `PERMISSION_DENIED`.
4. **Attendance Logic Bypass**: Guest submits `{ attending: "no", guestCount: 5 }`. -> `PERMISSION_DENIED`.
5. **String Exhaustion (Denial of Wallet)**: Guest submits 5,000-character `message` or `guestName` to `/rsvps` or `/publicWishes`. -> `PERMISSION_DENIED`.
6. **Timestamp Spoofing**: Guest submits RSVP with client timestamp instead of `request.time`. -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Guest writes to `/rsvps/` with a 200-char or special-character document ID. -> `PERMISSION_DENIED`.
8. **Shadow Field Injection (Wish)**: Guest adds `email` or `phone` to `/publicWishes`. -> `PERMISSION_DENIED`.
9. **Unauthorized Wish Deletion**: Non-admin user tries to delete a document in `/publicWishes`. -> `PERMISSION_DENIED`.
10. **Email Spoofing Attack**: User with `email: "jorgepinilla2012@gmail.com"` and `email_verified: false` tries to read `/rsvps`. -> `PERMISSION_DENIED`.
11. **Privilege Escalation**: Any signed-in user tries to write to `/admins/{theirUid}`. -> `PERMISSION_DENIED`.
12. **Unauthorized Invitation Tampering**: Non-admin tries to overwrite `/settings/invitation`. -> `PERMISSION_DENIED`.
