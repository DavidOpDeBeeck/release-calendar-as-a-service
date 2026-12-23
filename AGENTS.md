# AGENTS.md

Release Calendar shows a team and its clients which version is in use where, and what comes next. Someone sets the
rhythm of the releases once, and shares the link. The server uses Spring Boot and Simple Message Dispatch (SMD). The
[web app](#web-app) uses Solid 2 and Tailwind 4.

## Words we use

| Word | Meaning |
|---|---|
| Project | One calendar with its own link. |
| Environment | Where a version runs, such as TST or PRD. A project can have many. |
| Version | A number that goes up by one with each release. |
| Release | The day an environment gets its next version. |
| Sprint length | The number of days between two releases of an environment. |
| Release specification | In the code: the rhythm of one environment. Holds its first version, start date, sprint length, colour and reschedulings. In the app it's called a release, too. |
| Rescheduling | A release that moves from its own date to a later one. |

## Process

- Before starting, say what changes and what stays the same. If that's unclear, ask first.
- Work in your own git worktree.
- Give each fact one [home](#docs). Update it in the same pull request as the code, and link to it elsewhere.
- Every change reaches `master` through a [pull request](.claude/skills/pull-request/SKILL.md). Merge only when asked.
- Commits and pull requests don't say that an AI made them.

## Hard rules

- **Layers.** A module only uses the ones in its `build.gradle.kts`, as [Architecture](docs/architecture.md#modules)
  shows. The domain doesn't use Spring, SMD, the database or the API's records.
- **Saved data.** Projects saved by an earlier version still load, and their links keep working. What the API sends is
  also [what is saved](docs/architecture.md#database). Never edit a database changeset that is on `master`, add a new one.
- **The server decides.** Which version is out on which day comes from the server. The web app doesn't work it out again,
  except to preview what someone is still filling in.
- **Tests.** New behaviour on the server has a test of the [right kind](docs/development.md#tests). Check the web app
  [in a browser](.claude/skills/pull-request/SKILL.md#verification).

## Code

- Use records for commands and queries. Domain objects and what the API sends have a `Builder`, and don't change once
  built, except `Project`.
- Check rules in the domain with `validateConstraints` and a message from `ProjectValidationMessages`. The web app turns
  those into sentences.
- Inject through the constructor into `final` fields.
- Names: `UpdateProjectCommand`, `UpdateProjectUseCase`, `FindProjectByIdQuery`, `ProjectId`. What the API sends ends in
  `TO`.
- Don't add comments, also not in styles, tests or workflows. Say it with names and structure. A reason worth keeping goes
  in the pull request or in [the docs](#docs).

## Web app

Solid is version 2, which isn't like version 1 or React: read `rcaas-ui/node_modules/solid-js/CHEATSHEET.md` before you
write any. Lay out with Tailwind's classes. What depends on states or moves is in a CSS file next to its part. The
[colours](docs/architecture.md#web-app) have names, use those.

- Thin lines, a lot of white, and only the releases in colour. The nine colours stay easy to tell apart.
- Expect many environments: look at every screen with 3 and with about 18. Nothing permanent goes above the calendar but
  its bar.
- Write plain words: release, environment, version. No comparisons with trains or metros, and no name of the app in the
  screens.
- Move little: show what changed, and rest otherwise. Nothing moves while someone types, and what opens stays in place.
- Everything works by mouse, touch and keyboard, on a phone and a desktop, in light and dark. With reduced motion the
  result is the same without the movement.

## Docs

| Subject | Home |
|---|---|
| What people can do | [Features](docs/features.md) |
| Modules, messages, database and web app | [Architecture](docs/architecture.md) |
| Building, running and testing | [Development](docs/development.md) |

## Skills

- [brainstorm](.claude/skills/brainstorm/SKILL.md): decide together how something should look, move or work.
- [prototype](.claude/skills/prototype/SKILL.md): options people can play side by side in a working app.
- [smd](.claude/skills/smd/SKILL.md): read it before changing a command, query or handler, or adding an event, with
  [how we use SMD](docs/architecture.md#how-we-use-smd).
- [pull-request](.claude/skills/pull-request/SKILL.md): prepare, verify, update, stack or land pull requests, also for
  `full land` and `full stop`.
- [pull-request-review](.claude/skills/pull-request-review/SKILL.md): review one, fix it or merge it.
