---

name: delete-comment
description: Sweep the code's comments: classify each, delete it, move its decision to docs/conventions/, file an issue for each excuse, then lower the ratchet.
disable-model-invocation: true
---

Comments are banned by `docs/conventions/code.md` ("Code carries no comments"), held by the ratchet `scripts/checks/comments.ts` and its baseline `scripts/checks/comments-baseline.json`. This sweep brings the baseline down.

## 1. List

Run `docker compose run --rm --no-deps -T app node scripts/checks/comments.ts --list`. Each line is `file:line<TAB>"comment"`, one per comment the ratchet counts (directives and notes on a magic value are already left out). Done when the list is saved and counted.

## 2. Classify

Read every comment with the code it sits on, and give it one class:

- **Tautology**: says what the names, types or the code already show.
- **Stale**: describes code, a file or a behaviour that is no longer there, or repeats what `docs/conventions/` already says.
- **Excuse**: explains a workaround, a retry, a timeout, a hack the code would not need if it were right.
- **Decision record**: a non-obvious why that no name can carry (a constraint of a library, a security choice, a limit of the platform).

Done when every listed comment has a class. A doubt between Tautology and Decision record goes to Decision record.

## 3. Act

- **Tautology, Stale**: delete the comment.
- **Excuse**: delete it, and file one issue per workaround (`gh issue create -R Arcades2/tanstack-starter --label bug`) saying what happens, what the workaround is and where, and what a fix looks like.
- **Decision record**: write it into `docs/decisions/<zone>.md` as ``- `path`: the decision``. Before writing, read `docs/conventions/<zone>.md` and grep `docs/decisions/` for the path: when either already says it, the comment was Stale. Then delete the comment.

Done when the comments are deleted, each decision is in `docs/decisions/` and each excuse has its issue number.

## 4. Lock the gain in

1. `make format`, `make lint`, `make typecheck`, `make test`, `make test-e2e`: all green. The ratchet fails on a file with fewer comments than the baseline; that failure is expected until the next step.
2. `docker compose run --rm --no-deps -T app node scripts/checks/comments.ts --update`, then `make lint` again: green.

Done when `make lint` passes with the lowered baseline.

## 5. Report

Give the counts per class, the comment lines deleted, the issues filed, and the docs that gained decisions.
