# Architecture

A [web app](#web-app) in `rcaas-ui`, a server in `rcaas-api` and a [database](#database). Pictures:
[who uses it](../diagrams/Context%20Diagram.png), [the parts](../diagrams/Container%20Diagram.png) and
[the server's modules](../diagrams/Module%20Structure.png). The second one still says React, the web app is in Solid.

## Modules

The server has one Gradle project per layer. The folders are in `rcaas-api`:

| Module | Holds | Uses directly |
|---|---|---|
| `core/domain` | `Project`, its release specifications, the calendar made from them, and the rules | `framework` |
| `core/transfer-object` | What the API sends and gets, also inside commands and queries. Names end in `TO`. | |
| `core/driving-port` | The commands and queries | `transfer-object` |
| `core/driven-port` | What the use cases need from outside: `ProjectRepository`, `ProjectQueryRepository` | `domain`, `transfer-object` |
| `core/use-case` | One class per command or query, which handles it | `domain`, both ports, `framework` |
| `driving-adapter` | The HTTP controllers and what an error looks like | `driving-port`, `framework` |
| `driven-adapter` | The database | `driven-port` |
| `application` | Starts it all, with the settings, metrics and traces | `use-case`, both adapters |
| `framework` | Checking rules and collecting the messages | |
| `core/test-constant` | Example projects, only for tests | `domain`, `transfer-object` |

A module also gets what its ports pass on: `domain` and `transfer-object`. `use-case`, both adapters and `application` each
have a Spring configuration class. The other modules don't need Spring.

## Commands and queries

A controller sends a command or a query through SMD's gateway, in one transaction. To create or update, the use case makes
or loads a `Project`, calls it and saves it. For the calendar it loads the `Project` and saves nothing. To read a project,
it takes what's saved as it is. There are no events.

| Request | Message |
|---|---|
| `POST /api/v1/projects` | `CreateProjectCommand` |
| `PUT /api/v1/projects/{id}` | `UpdateProjectCommand`, with the name and every release specification |
| `GET /api/v1/projects/{id}` | `FindProjectByIdQuery` |
| `GET /api/v1/projects/{id}/calendar?yearMonth=2026-12` | `GenerateCalendarQuery` |

- A broken rule gives status 400 with a list of messages, such as `FROM_DATE_SHOULD_BE_BEFORE_TO_DATE`.
- An update replaces the whole project. When two people save at the same time, the last one wins.

### How we use SMD

The [SMD skill](../.claude/skills/smd/SKILL.md) says how to work with it. It describes 0.0.14, the version in
`rcaas-api/gradle/libs.versions.toml`, and was copied from commit `ca7bcb1` of
[SMD](https://github.com/DavidOpDeBeeck/simple-message-dispatch), without its evals. Update both together. Where we
differ from it:

| In the skill | Here |
|---|---|
| One project with a package per layer | [A Gradle project per layer](#modules) |
| `Get<Thing>Query` | `Find<Thing>Query`, or what it does, as in `GenerateCalendarQuery` |
| Commands and queries in `drivingport.command` and `.query` | Together in `drivingport.project` |
| Interceptors in `infrastructure` | In `application.observability` |
| One handler class per subject, such as `TicketQueryHandler` | One `UseCase` class per command or query |
| Query results in `drivingport.transferobject` | In `core/transfer-object`, as the database [saves them](#database) too |
| A message checks its own values | It only refuses what the server itself should have filled in. The domain checks what people enter, and has the messages for it. |
| `@Aggregate`, loaded from its events | `Project` is loaded and saved whole. Its history isn't needed. |
| Flyway | [Liquibase](#database) |
| Who acted is the `Principal` | There are no accounts, so nobody knows. |
| Wrong handlers stop the server from starting | Beans are made when they're first needed, so it shows at the first command or query. The tests that send one fail. |

## The calendar

Nothing is stored per day. `CalendarFactory` makes six weeks from the release specifications each time it's asked. A
`SprintBasedReleaseSpecification` says which version is in use on a date. There's a release on a day when that version
differs from the day before. A rescheduling holds the version back until its last date.

## Database

PostgreSQL, with one table, `projects`: the ID, and the project as JSON. The JSON is a `ProjectTO`, the same record the
API sends. So renaming or removing a field in a `TO` also changes how saved projects are read. Dates are saved as
`[2026, 12, 1]`.

Liquibase makes the table. Changesets are numbered files in `rcaas-api/driven-adapter/src/main/resources/db/changelog`,
listed in `master.xml`.

## Web app

| Folder in `rcaas-ui/src` | Holds |
|---|---|
| `App.tsx`, `ProjectPage.tsx`, `start` | The routes: the start page `/` and a project's page `/:id` |
| `bar`, `calendar`, `settings` | The parts of a project's page |
| `environments` | Choosing which environments are on the calendar, and what's next for them |
| `controls` | Buttons, fields, the drawer, icons and the pill that a version is in |
| `api.ts` | Every request to the server, and the sentences for its messages |
| `project.ts` | The project and month on the page, and saving a change |
| `coming.ts` | What each environment has in use today, and its releases in this month and the next |
| `calendar/lanes.ts` | The environments on each day, put together from the calendar and the project |
| `calendar/layout.ts` | Whether the calendar is in weeks or in rows |
| `calendar/months.ts` | The months around the one you see in rows, loaded ahead |
| `calendar/moving.ts` | Dragging the days with a mouse, and gliding to another month |
| `domain` | The types of what the server sends, and `YearMonth` |

`app.css` names the colours for light and dark, and Tailwind has them as `bg-surface` or `text-muted`. The nine colours
of versions are `--v-red` and so on. `colourOf` sets one as `--v` on an element, and `--on` is then black or white,
whichever is easier to read on it.

nginx serves the build and passes `/api` on to the server.

## Metrics and traces

The server has its health and Prometheus metrics on port 8081, under `/actuator`. With `OTEL_TRACE_ENABLED=true` it sends
every request, command and query as a trace to `OTEL_TRACE_ENDPOINT`.
