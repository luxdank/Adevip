# Security Specification — ADEVIP 2027

## 1. Data Invariants
1. **Prayer Request Confidentiality (PII Isolation)**: `prayerRequests` documents contain sensitive personal disclosures and optional WhatsApp numbers. Public visitors may ONLY `create` with `consentAccepted == true` and `status == 'new'`. Reading (`get`, `list`), updating, or deleting prayer requests is strictly restricted to verified pastoral team members (`isPastoralAdmin()`).
2. **Server-Enforced Timestamps & Strict Keys**: `createdAt` and `updatedAt` MUST match `request.time`. All documents enforce `keys().hasAll(...)` and `keys().hasOnly(...)` on creation and `affectedKeys().hasOnly(...)` on update.
3. **Click Metric Integrity**: Public visitors may initialize a metric at `count == 1` or increment an existing counter by strictly `existing().count + 1`. Arbitrary overrides, decrements, or shadow fields are rejected. Reading analytics (`get`, `list`) is restricted to verified pastoral team members.
4. **Pastoral RBAC Hardening**: Only the bootstrapped verified admin (`lhgsdos@gmail.com` with `email_verified == true`) can add or remove members in `pastoralTeam/{memberId}`. Users cannot self-assign roles.
5. **Path ID Hardening**: All document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `get` or `list` on `/prayerRequests`.
2. Signed-in non-team user `list` on `/prayerRequests`.
3. Spoofed admin email with `email_verified == false` attempting to read `/prayerRequests`.
4. `prayerRequests` create with `status: 'contacted'` (state shortcutting).
5. `prayerRequests` create with `consentAccepted: false`.
6. `prayerRequests` create with shadow field `{ isVerified: true }`.
7. `prayerRequests` create with forged client timestamp `createdAt` != `request.time`.
8. `prayerRequests` create with 1.5KB string in `{requestId}` or >1000 chars in `message`.
9. Unauthenticated `clickMetrics` update attempting to set `count: 99999` (must only allow `existing.count + 1`).
10. Unauthenticated `clickMetrics` update attempting to mutate `channelId` or `label`.
11. Non-admin signed-in user attempting to write to `/pastoralTeam/{uid}` to escalate privileges.
12. Pastoral team update on `/prayerRequests/{id}` attempting to modify immutable `message` or `createdAt`.
