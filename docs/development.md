# Development

You need Java 25, Docker and Node 24 with pnpm 11. Without pnpm, use `npx -y pnpm@11.1.2` instead.

## Run

From the root of the repository, start a database, then the server on port 8080:

```bash
docker run --rm -d -p 127.0.0.1:5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=rcaas postgres:17-alpine
cd rcaas-api
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/rcaas ./gradlew :application:bootRun
```

Then, in another terminal, the web app on port 5173, which passes `/api` on to the server:

```bash
cd rcaas-ui
pnpm install
pnpm run dev
```

`docker-compose.yml` is for a server, such as [Test Drive](../.claude/skills/pull-request/SKILL.md#test-drive). It opens
no ports on your own machine.

## Build

```bash
(cd rcaas-api && ./gradlew build --parallel)                             # the server, with every test
(cd rcaas-ui && pnpm install --frozen-lockfile && pnpm run lint && pnpm run build)  # the web app
```

GitHub runs both for every [pull request](../.claude/skills/pull-request/SKILL.md#ci).

## Tests

### The server

Each kind is in the `src/test` of its own module.

| Module | What to test there | How |
|---|---|---|
| `core/domain` | Rules, such as which version is in use on a date | Plain JUnit |
| `core/use-case` | Commands and queries | `@UseCaseTest`, with `ProjectTestRepository` for the database |
| `driven-adapter` | Saving and loading | `@IntegrationTest`, against PostgreSQL in Docker |
| `application` | A whole flow over HTTP | `@AcceptanceTest`, against the running server |

- Start from the examples in `ProjectTestConstants`.
- In a use case test, send the command or query with `smd.send(...)` and check the answer or the repository.
- Run one class with `./gradlew :core:use-case:test --tests '*UpdateProjectUseCaseTest'`.

### The web app

`pnpm test` in `rcaas-ui` builds the web app and clicks through it in Chromium, WebKit and on a phone's size. The browsers
run in Docker. Add a name to run less, such as `pnpm test start --project webkit`. GitHub doesn't run these.

- The tests are in `rcaas-ui/tests`, one file per part. They find things by the names people see or hear.
- They don't need the server. [`tests/server.ts`](../rcaas-ui/tests/server.ts) answers instead, by the same rules. When
  those change in `core/domain`, change them here too. The [prototypes](../.claude/skills/prototype/SKILL.md) use it as well.
- It's always 14 January 2027.
- How it looks and moves, you still [check yourself](../.claude/skills/pull-request/SKILL.md#verification).
