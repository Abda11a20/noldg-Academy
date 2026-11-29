# ADR-021: Attempt state machine with server-owned deadlines, order, and grading

## Status

Accepted for F8B.

## Decision

Student attempt execution is modeled as an explicit typed state machine (`loading`, `in_progress`, `saving`, `offline`, `submitting`, `submitted`, `closed`, `failed`) in `useAttemptSession`. All unsaved answers remain strictly in memory (no `localStorage` or `sessionStorage`) and synchronize to the server through an ordered sequential autosave queue with monotonically incrementing `sequence` numbers, bounded exponential backoff, online recovery flushing, and server-wins conflict reconciliation.

## Context

Student exams, homework, and lesson quizzes run over unreliable networks where duplicate or reordered saves could overwrite newer selections, and where client clocks cannot be trusted for deadlines, question order, or grading.

## Consequences

- The server alone decides question selection, shuffling, option order, deadlines (`deadlineAt`), tab-leave enforcement (`ATTEMPT_AUTO_SUBMITTED`), scores, and result visibility (`resultsVisible`).
- The attempt timer is display-only, computed from the server clock offset (`deadlineAt` and `serverNow`) and resynchronized on every autosave response.
- At zero the UI triggers the idempotent submit endpoint once; if the server rejects writes with `DEADLINE_PASSED` or `ATTEMPT_CLOSED`, the UI routes to the result screen showing that saved answers were submitted.
- On `SEQUENCE_CONFLICT` the hook refetches the server attempt, reconciles local state with the server version winning, and notifies the student if any local selection changed.
- Upon submission and result load, open attempt content is purged from the React Query cache so answers and review payloads are not retained longer than needed.
