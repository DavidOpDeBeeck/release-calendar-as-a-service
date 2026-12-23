---
name: prototype
description: Make options for a Release Calendar screen, movement or whole flow that people can play side by side, replay and slow down, in a working UI with an invented project. Use for a mock-up or prototype, for options during a brainstorm, or to map a user journey or how several screens fit together.
---

# Prototype

For a single design, show it directly. For a [brainstorm](../brainstorm/SKILL.md), use its option IDs and
recommendation. Every pane is a working app, with the server invented in the browser. It lives in a disposable
worktree outside every checkout. Never push it.

## Set up

From your own checkout, with what you want to show committed, run [start](start) from this skill's folder with an
unused absolute path, such as `~/rcaas-prototypes/month-view`. It puts the [template](template) next to the app there. The
panes show that app, so whatever you change in the scratch worktree is what people play.

## Fill the template

All paths are in the scratch worktree's `rcaas-ui/src/prototype/`.

- **Options**: change the app itself, in `rcaas-ui/src`. Ask which option it is with `if (shown.option === 'B') …`, with
  `shown` from [shown.ts](template/shown.ts). For directions that differ a lot, give each a folder of its own and choose
  where it's used. Another option loads its pane afresh, so code that runs once can ask too.
- `Today` is the app as it is on your branch. Include it when the app already has something for the question, and keep it
  as it is.
- To go on from an earlier choice, start from its branch or copy its files from that prototype's worktree.
- **Rounds and scenes**: fill [options.ts](template/options.ts). A round has a title, a recommended ID and options with
  an ID and a note. For a single design use A alone. Append refinements as new rounds, so earlier links still work.
- A scene is a project with releases, and `play`: what happens, again with every replay. It can `wait` and do what you'd
  do: `tap('Go to next month')`, `fill('Project name', 'Webshop')` and `press('ArrowRight')`. Keep the names of buttons
  and fields the same in every option, and the scene plays in all of them. See [types.ts](template/types.ts) and
  [server.ts](template/server.ts). The answers come from the server that the
  [app's own tests](../../../docs/development.md#the-web-app) use. `today` is the date in every scene. Pick scenes that
  matter, such as many environments, rescheduled releases, an empty project or a server that's slow or `broken`, and one
  without `play` to try it by hand.

Solid is version 2: read `node_modules/solid-js/CHEATSHEET.md` before you write any. With reduced motion the result is
the same, only without the movement. The frame slows down everything that goes by CSS, `element.animate`, timers or
`requestAnimationFrame`. It also decides about `dark:` and `motion-reduce:`.

## Share

From `rcaas-ui/`, run `npx tsc --noEmit`. Start `npx vite --host 0.0.0.0 --port <port> --strictPort` in the background
on a free port starting at 5310.

Open `http://<address>:<port>/` using the network address (`src` from `ip route get 1.1.1.1`), as people often look on
another device. The address holds what's shown: `#r2/A2+A1/Three environments/quarter/phone/dark` compares two options in
round 2, four times as slow. Speeds are `half`, `quarter`, `tenth` and `still` (reduced motion), and sizes `phone` and `desktop`.

Look at it yourself before you share: at `tenth`, light and dark, on a phone's size, in Chromium and in WebKit. WebKit
runs with Playwright in `mcr.microsoft.com/playwright:v1.66.0-noble` and differs most in what turns over or is cut off.
Share the link to the intended view. Keep the server running through feedback. When the choice is made, note it in the
pull request that builds it, stop the server and remove the worktree with `git worktree remove --force`.

## A flow over several screens

Name the person, such as whoever plans the releases or a client who opens the link, and their goal. Walk the flow one
step at a time: where they are, what they see, what they do and what others with the link see. Add a path for each
outcome that changes what they see, such as a slow server or a date that's refused. Note where they wait or need to know
something no screen says.

Make one round with option A alone and a scene per step, in order. The frame then lists them as steps. Give each a name,
a `note` on what the person does and its `path`: `/` is the start page. The app itself works, so people can also walk on
by hand. Limit other rounds to their own steps with `scenes`.

Lead with the link and the paths in a line each. Then one row per step: screen (existing, changed or new), what moves
on the way in and out, what the server sends, and what's still open. Take open ones to a [brainstorm](../brainstorm/SKILL.md).
