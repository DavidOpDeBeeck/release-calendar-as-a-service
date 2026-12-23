---
name: pull-request-review
description: Review, trim or minimize a Release Calendar pull request yourself, fix it, or squash-merge it when asked. For preparing one or taking several in order use pull-request.
---

# Pull request review

## Review

Wait for the authoring session to finish and [CI](../pull-request/SKILL.md#ci) to pass.
Read [earlier findings](findings.md), the title, description and any linked issue. Pull the branch, fetch, and read each
commit and the full diff from `git merge-base origin/<base> HEAD`. In a [stack](../pull-request/SKILL.md#stacks) the
base is the parent's branch.

Apply the [review standards](#review-standards). [Fix and check](#fixes) the change, then leave one [comment](#comment).
Unresolved problems block merging. [Merge](#merge) only when asked.

## Review standards

- **Goal.** Check that the change does what the [description](../pull-request/SKILL.md#description) promises, on every
  screen, for whoever plans the releases and for whoever only opens the link, and that
  [Features](../../../docs/features.md) still says what people can do.
- **Rules.** Check the [hard rules](../../../AGENTS.md#hard-rules) and the conventions for [code](../../../AGENTS.md#code)
  and the [web app](../../../AGENTS.md#web-app).
- **Compatibility.** Changesets on `master` stay untouched. Projects saved before the change still load, and their
  links still work. The TypeScript types match what the server sends.
- **Proof.** Existing tests still cover as much. New behaviour on the server has a test of the
  [right kind](../../../docs/development.md#tests), and new behaviour of the web app has a
  [browser test](../../../docs/development.md#tests).
- **Scope.** Keep what the description promises. Keep a second feature too, but flag it if the description missed it.
  Check all callers.
- **Remove** unrelated refactors, moves, renames, formatting churn, dead or duplicate code and tests,
  stale names and comments, debug output, TODOs and unused dependencies. Look for abstractions wider than
  needed, such as a class or helper with one caller, unused options or needless public visibility.
  Suggest unrelated bug fixes separately.

A problem blocks when merging would break `master`: a bug people would notice, lost data, a race, an exposed secret or a
broken project rule. Prove a bug with a failing test, or with the steps and the wrong outcome. Leave out matters of taste.

## Fixes

Make the smallest correction. Update the description for any behaviour it missed. Put reusable lessons in
[findings.md](findings.md) in the same commit, one general line per pattern. Combine related entries.

Run the [local checks](../pull-request/SKILL.md#before-pushing) even without fixes. Report any tests you couldn't run.
Repeat a failed check without your fixes. Undo a fix that broke it. Report failures that were there before.

If you made fixes, name each in the commit, push to the pull request branch and wait for [CI](../pull-request/SKILL.md#ci).

## Comment

Write one short line per fix or decision to keep something. Mention only failed or skipped checks.
Start each blocker's line with “Blocks:”. With nothing to fix and no blockers, push nothing and comment
“Nothing to fix ✅”.

## Merge

Only when asked, including by [`full land`](../pull-request/SKILL.md#full-flow). Stop on a known blocker.

1. Run `git fetch origin master`. If `git merge-base --is-ancestor origin/master HEAD` fails,
   [update the branch](../pull-request/SKILL.md#keep-it-up-to-date). Stop on unresolved conflicts.
2. Record the head SHA. Require [CI](../pull-request/SKILL.md#ci) to pass on it. Fetch `master` again.
   If it moved, repeat from step 1.
3. Squash-merge only that head, with the pull request title and number and a newline as the body.
   An empty string makes GitHub list the commits.
   `gh api -X PUT repos/DavidOpDeBeeck/release-calendar-as-a-service/pulls/<number>/merge -f merge_method=squash -f sha=<head sha> -f commit_title="<title> (#<number>)" -f commit_message=$'\n'`.
4. Run `git fetch origin master` and check that `git log -1 --format=%B origin/master` shows only the title.

### In a stack

The merge in step 3 doesn't work for a [stack](../pull-request/SKILL.md#stacks), and `gh stack merge` can't be told which
commit was checked. Land one pull request at a time, from the bottom, with all four steps for each. Use this as step 3:

`gh api -X PUT repos/DavidOpDeBeeck/release-calendar-as-a-service/pulls/<number>/merge-async -f merge_method=squash -f sha=<head sha> -f commit_title="<title> (#<number>)" -f commit_message="<message>"`

- The message says in a sentence or two what changes. Here a newline makes GitHub list the commits, too. In step 4,
  check that only the title and the message show.
- It also lands every open pull request below it. Check first that there are none.
- While it answers `pending`, read `pulls/<number>/merge-async/<uuid>` with the `uuid` it gave, until it says `merged`.
- [GitHub then rebases the next one](../pull-request/SKILL.md#stacks), within seconds, so that has a new head to
  check.
