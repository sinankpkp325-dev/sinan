# Security Specification & Payload TDD

## 1. Data Invariants
1. Only the verified administrator (`request.auth.token.email == 'sinankpkp325@gmail.com' && request.auth.token.email_verified == true` OR an existing `/admins/{uid}` document) can write to `siteSettings`, `projects`, `services`, `skills`, `testimonials`, and `faqs`.
2. Anyone can read public portfolio content (`siteSettings/profile`, `projects`, `services`, `skills`, `testimonials`, `faqs`).
3. Anyone can **create** a new document in `messages/{messageId}` if and only if all keys match the exact allowlist, `status == 'new'`, `adminNotes == ''`, email matches pattern, string sizes stay within bounds, and `createdAt == request.time`.
4. **No public or non-admin user** can `get`, `list`, `update`, or `delete` documents in `messages` (strict PII isolation).
5. Admin updates to `messages` must pass `isValidMessage()`, preserve immutable `createdAt`, `name`, `email`, `service`, `budget`, and `message`, use `affectedKeys().hasOnly(['status', 'adminNotes', 'updatedAt'])`, and set `updatedAt == request.time`.
6. Document IDs on all single-document paths must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
7. All arrays (`stats`, `tags`, `tools`, `deliverables`, `highlights`) have hard size caps (`<= 6`, `<= 10`, or `<= 12`).

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Signed-in user with `email: 'sinankpkp325@gmail.com'` and `email_verified: false` attempts to write `siteSettings/profile`.
2. **Non-Admin Content Tampering**: Signed-in unrelated user attempts to create/update `projects/reel-1`.
3. **Public Inbox Scraping (`list`)**: Unauthenticated or non-admin user queries `collection(db, 'messages')`.
4. **Public Inbox Read (`get`)**: Non-admin user reads `doc(db, 'messages', 'msg-1')`.
5. **Shadow Field Injection on Message Create**: Visitor submits message with extra field `"isAdmin": true` or `"verified": true`.
6. **Pre-Set Status Shortcutting on Create**: Visitor submits message with `"status": "replied"` instead of `"new"`.
7. **Admin Notes Injection on Create**: Visitor submits message with non-empty `"adminNotes": "Approved discount"`.
8. **Fake Timestamp on Create**: Visitor submits message with client-spoofed `createdAt` instead of `request.time`.
9. **Oversized Denial-of-Wallet Payload**: Visitor submits a 100KB `message` string (> 4000 chars).
10. **ID Poisoning**: Attacker writes to `projects/bad$id with spaces!`.
11. **Unbounded Array Attack**: Admin or attacker submits `project.tags` with 50 items (> 10).
12. **Immutable Field Overwrite on Message Update**: Admin update tries to modify `email` or `createdAt` on an existing message instead of only `['status', 'adminNotes', 'updatedAt']`.

## 3. Rules Verification Checklist
- `rules_version = '2';`
- Default-deny catch-all at top of `match /databases/{database}/documents`
- Zero `incoming()` / `request.resource` usage in `allow read` or `allow delete`
- Zero blanket `isSignedIn()` reads on PII collections
- Server `request.time` enforced on every `createdAt` and `updatedAt`
- ESLint `@firebase/eslint-plugin-security-rules` clean with zero errors
