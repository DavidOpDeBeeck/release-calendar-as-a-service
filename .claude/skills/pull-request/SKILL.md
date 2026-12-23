---
name: pull-request
description: Prepare, open, describe, verify, update or finish a Release Calendar pull request. Use for shipping a change, stacks, taking several to master in order, and requests starting with "full land" or "full stop".
---

# Pull request

## Prepare a pull request

1. Work in your own git worktree. Branch from the latest `origin/master`, one change per branch, unless asked
   to [stack](#stacks).
2. [Check the change](#before-pushing), push and open against the chosen base. For new and existing pull
   requests, [write the description](#description) and [verify the change](#verification).
3. Once [CI](#ci) passes, report the pull request, its Test Drive address and anything unchecked. For a review or a
   merge, use [review](../pull-request-review/SKILL.md).

## Full flow

For **`full stop`** and **`full land`**, implement the change and [prepare the pull request](#prepare-a-pull-request)
up to a passing [CI](#ci).

- **`full stop`** ends there. The pull request stays open for the person.
- **`full land`** then [squash-merges it](../pull-request-review/SKILL.md#merge), without a review.

Report the link, whether it waits or merged as `<sha>`, and anything left to do. If CI keeps failing or the change
doesn't do what was asked, leave it open. Say why, number the decisions and recommend one option for each.

## Before pushing

Check the whole change against its base, including updates and review fixes. Never force-push.

| Change | Local checks |
|---|---|
| Only documentation or skills | Skip the builds. Check affected links, examples and instructions, and run the scripts you changed. |
| Only the web app in `rcaas-ui/` | In that folder, run `npx -y pnpm@11.1.2 install --frozen-lockfile` and `npx -y pnpm@11.1.2 run build`. |
| Only the server in `rcaas-api/` | In that folder, run `./gradlew build --parallel` with Docker running. It includes every test. |
| Both | Run both builds. |
| A `Dockerfile` or `docker-compose.yml` | Also run `docker compose build`. |

Push only after checks pass, with the [busy machine](#busy-machine) exception. Every push needs [CI](#ci).

### Busy machine

If machine load explains a failure (e.g. Docker ran out of networks), rerun the affected classes alone with
`./gradlew <project>:test --tests '<class>'`, such as `:core:use-case:test`. If they pass, push and name them in the
description. Never push after an unexplained failure.

### CI

The [Build workflow](../../../.github/workflows/build.yml) has two checks, `Server` and `Web app`. Wait for both on
the exact head before a review or merge. In T3 Code, watch the pull request, otherwise use `gh pr checks <number>`.
No checks at all isn't a pass. A branch from before the workflow needs `master` [merged in](#keep-it-up-to-date) first.
Fix failures, check and push again.

## Description

Write the title like the commits on `master`: `feat:`, `fix:`, `docs:`, `refactor:` or `chore:`, then the result in
plain words, e.g. “feat: filter the calendar by environment”.

Start with one to three sentences on what was wrong or missing and what people can do now. Then add only the parts
that apply, about one screen in all:

- **Chosen from the prototypes**: the picks that were made, with their letters.
- **How it works**: three to five lines on what matters in the code, such as the API, database changes or settings.
- **Tested**: what you checked and where. End with what you didn't check and why.
- **Worth knowing**: risks, decisions worth questioning and problems you saw but left alone.

Link an issue it resolves with `Closes #<number>`. Omit the history and anything obvious from the diff. Commits and pull
requests don't say that an AI made them. Never link a prototype: it only runs on someone's own machine.

## Verification

| Change | Check |
|---|---|
| Only skills, docs or build files | Verify directly with the [checks above](#before-pushing). No running app or media needed. |
| Fix | Reproduce it first, then check the fix on the running branch. |
| Other changes | Check everything the description promises on the running branch. |

For a running app, use the pull request's [Test Drive preview](#test-drive) once it runs your commit, or run the branch
locally. Never use production.

For something people see, check desktop and phone sizes, light and dark, and reduced motion, in Chromium and in WebKit.
Look at a project with three environments and one with about 18. If a change saves something, open the link in a second
browser to see what others see.

### Test Drive

A stack into `master` gets a preview by itself, on `stack-<number>.releasecalendar.dodb.app`. A single pull request
only gets one when you start it, on `pr-<number>.releasecalendar.dodb.app`. Each preview starts with an empty database.
The Test Drive tools say which commit it runs and why it failed. A visit asks for a sign-in: use a DayPass test user, and
delete it afterwards.

## Show it

- **Video**: 10–20 seconds of one flow in light mode, under 10 MB. Use Playwright `recordVideo` for a
  `.webm`, viewport and video 1600×1160, zoom 2× for an 800×580 view.
- **Screenshots**: `deviceScaleFactor: 2`, cropped to the change. Put the same state before and after side by side in a
  table, or only after for something new.

Attach with `gh pr create --attach` or `gh pr edit --attach <file>`, using `![alt](./file)` in the body.
Read back with `gh pr view --json body`. Put a video's address on its own line and save with `gh pr edit --body-file`.
Without attachment support, give the person the files. Never commit screenshots or videos.

## Keep it up to date

Add requested changes to the existing branch. When its base moves, fetch and merge the base in, such as
`git merge origin/master`. Never rebase a pushed branch. Preserve both sides of conflicts.

For database changes, add the next numbered file in `rcaas-api/driven-adapter/src/main/resources/db/changelog` and
include it in `master.xml` there. Never edit a changeset that is on `master`. If numbers clash, renumber the one that
isn't there yet.

[Check and push](#before-pushing), refresh the title, description and media, and wait for [CI](#ci).

## Stacks

Only on request, branch from the parent and target it. Start the description with `Stacked on #<parent>.`
Make the stack on GitHub with `gh stack link <number> <number>`, lowest first, and add to it with
`gh stack link <stack> <number>`. `gh stack view` shows a checked-out stack.

- Every pull request in a stack works on its own, as each one can land without those above it.
- Put a change in the lowest pull request it belongs to, then merge each branch into the one above it, up to the top.
  A stack has one Test Drive preview, which runs the top pull request.
- `gh stack sync`, `rebase` and `modify` rewrite pushed branches. Don't use them.
- Merging a pull request also lands everything below it. If the person didn't ask for those too, stop and ask.
- After the parent lands, GitHub rebases the child onto `master`, pushes that and retargets it. With nothing unpushed of
  your own, take it over with `git fetch` and `git reset --hard origin/<branch>`. If GitHub didn't, merge `origin/master`
  into the child and retarget with `gh pr edit <number> --base master`. [Check and push](#before-pushing) each update.

## Several in order

List the named pull requests, or all open non-drafts for “the open pull requests”, with
`gh pr list -R DavidOpDeBeeck/release-calendar-as-a-service --json number,title,baseRefName,headRefName,isDraft,files`.
Show the order and why, parents and dependencies first, then lowest number. Proceed in that order.

- [Update](#keep-it-up-to-date) each branch, following [Stacks](#stacks) for parent changes.
  Report and wait after each by default. When asked to land them all, [merge](../pull-request-review/SKILL.md#merge)
  each in turn.
- If one fails or stays open, stop for the ones that depend on it or change the same files. Otherwise continue.

Report each merge SHA, wait or decision needed.
