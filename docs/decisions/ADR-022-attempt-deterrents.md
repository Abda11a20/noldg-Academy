# ADR-022: Attempt UX deterrents versus security protection

## Status

Accepted for F8B.

## Decision

The student attempt screen provides lightweight convenience deterrents only: blocking copy and context-menu events on question stems/options, offering an optional student-initiated fullscreen toggle (never forced), and reporting Page Visibility API / window blur tab-leave increments to the server with a calm warning banner. None of these client behaviors are treated or documented as cheat-proof security protection.

## Context

Browser-side event listeners can always be bypassed by a determined user. Real assessment integrity belongs in server-side controls (frozen snapshots, server-enforced deadlines, single-device policies, per-student shuffling, delayed result visibility, and server-side suspicion flagging).

## Consequences

- Copy/context-menu blocking is scoped strictly to the attempt question container and never traps keyboard navigation or assistive technology.
- Fullscreen mode is strictly opt-in via an accessible button and degrades cleanly when unsupported or declined by the browser.
- Tab leaves are counted conservatively and sent with the next autosave; the server decides whether an attempt is flagged or auto-submitted (`ATTEMPT_AUTO_SUBMITTED`).
- Correct answers are never sent to the browser before `resultsVisible` is true and are never placed in URLs, logs, or persistent storage.
