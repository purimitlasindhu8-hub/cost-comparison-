# True Cost Compare — Firestore Security Specification

## 1. Data Invariants
1. Every saved comparison lives strictly under `/users/{userId}/comparisons/{comparisonId}` and must carry `ownerId == userId == request.auth.uid`.
2. Every quotation lives in the subcollection `/users/{userId}/comparisons/{comparisonId}/quotes/{quoteId}` and must pass the parent ownership gate (`ownerId == request.auth.uid`).
3. No PII (email, phone, address) is stored in any Firestore document.
4. `deliveryCharge` and `taxAmount` are strictly `null` (not confirmed) or non-negative numbers `>= 0` (typed `0` = free).
5. `createdAt`, `ownerId`, and `comparisonId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. All strings and numbers enforce explicit length and range boundaries matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user write**: `ownerId: "victim_uid"` written under attacker's path -> denied (`ownerId == request.auth.uid`).
2. **Unverified email write**: valid payload with `email_verified: false` -> denied (`isVerifiedUser()`).
3. **Shadow field injection on comparison**: extra key `isApproved: true` -> denied (`hasOnly(...)`).
4. **Shadow field injection on quote**: extra key `adminDiscount: 9999` -> denied (`hasOnly(...)`).
5. **Negative delivery charge**: `deliveryCharge: -500` -> denied (`val >= 0`).
6. **Negative pack size**: `packSize: 0` or `-10` -> denied (`packSize > 0`).
7. **Invalid string-typed charge**: `taxAmount: "free"` -> denied (`isNullableCharge`).
8. **Spoofed timestamp**: `createdAt: Timestamp(2020-01-01)` -> denied (`createdAt == request.time`).
9. **Mutating immutable ownerId**: updating `ownerId` on an existing comparison -> denied (`incoming().ownerId == existing().ownerId`).
10. **Orphaned quote**: creating a quote pointing to a non-existent or another user's `comparisonId` -> denied (`isParentComparisonOwnerAfter`).
11. **Oversized ID poisoning**: `comparisonId` of 200 characters or invalid symbols -> denied (`isValidId`).
12. **Blanket list scraping**: querying `/users/otherUser/comparisons` -> denied (`request.auth.uid == userId && existing().ownerId == request.auth.uid`).

## 3. Red Team Audit Summary
- Shadow Update Test: PASS (`keys().hasOnly` on create, `affectedKeys().hasOnly` on update).
- Email Spoofing Test: PASS (`email_verified == true` enforced on all writes; no hardcoded email checks).
- PII Blanket Test: PASS (zero PII stored; all reads restricted to owner).
- Query Trust Test: PASS (all `allow list` rules check `request.auth.uid == userId && existing().ownerId == request.auth.uid`).
- Value Poisoning Test: PASS (`isValidComparison` and `isValidQuote` run before all update branch logic).
