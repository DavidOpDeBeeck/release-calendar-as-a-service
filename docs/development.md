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
(cd rcaas-ui && pnpm install --frozen-lockfile && pnpm run build)        # the web app
```

GitHub runs both for every [pull request](../.claude/skills/pull-request/SKILL.md#ci). `pnpm run lint` isn't one of
them: the React app doesn't pass it.

## Tests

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
- The web app has no tests. Check it in a browser, as the
  [pull request skill](../.claude/skills/pull-request/SKILL.md#verification) says.
