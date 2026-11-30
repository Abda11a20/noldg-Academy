# Instinct fixes (branch `instinct/all-fixes`)

Based on `main` at d128a0f. Source: F0-F10 frontend audit. No backend changes.
Status values: local-tested = lint/typecheck/unit tests pass, not live-tested = not yet run against the live backend.

| # | Item | Status | Commit(s) | Per-item branch / PR |
|---|------|--------|-----------|----------------------|
| F-1 | Email OTP verify/resend enabled by default in live mode | local-tested, not live-tested | 055a05b | fix/f-1-email-otp-live, PR #7 (draft) |
| F-2 | Teacher signup honors backend `emailVerificationRequired` | local-tested, not live-tested | 4628b59, 9ec30b8 | fix/f-2-teacher-email-verification (local) |
| F-3 | Login `EMAIL_NOT_VERIFIED` goes to /verify-email | local-tested, not live-tested | 8d1b5fe | fix/f-3-email-not-verified-login (local) |
| F-5 | Track guard: in live mode a student with no saved track is redirected to /account (Profile tab already has the track picker) with an explanatory notice | local-tested, not live-tested. **UX needs Abdullah's confirmation** | see git log | none yet |
| F-6 | Wrong paths: live `PATCH /auth/password` (401 -> PASSWORD_INCORRECT, logout after success) and live `POST /orders/manual`. Capability flags unchanged (still off in live) | local-tested, not live-tested | 2a1e0bf, bcfb47d | none yet |

Live backend was returning HTTP 500 (FUNCTION_INVOCATION_FAILED) when these were written, so no live test has run yet.

## Notes on F-5 (track / 409)

Source: backend `STUDENT-TRACKS.md` and `product.controller.js` (Mahmoudashraf213/Noldg-Academy @ ae3a444). `GET /api/products` returns 409 (error code `CONFLICT`, message "Select your study track in your profile before browsing products") for a student whose profile has no `trackId`. The portal does not call `GET /api/products` yet (browse uses teacher endpoints), so there is nothing to map a 409 on today. The guard avoids the 409 by sending trackless students to choose a track before using the student area. Not done: wiring the student catalog to `GET /api/products` (needs a product decision).
The "choose your track" flow = redirect to `/account?trackRequired=1`, existing Profile tab picker, `PUT /auth/update {trackId}`. Live mode only.
