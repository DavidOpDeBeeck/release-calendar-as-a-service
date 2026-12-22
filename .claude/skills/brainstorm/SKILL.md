---
name: brainstorm
description: Help someone decide how a Release Calendar feature, screen, movement or architecture should work. Use for exploring options, comparing designs or thinking through a change before building it.
---

# Brainstorm

## Understand

Say in a line or two what's being decided and what stays the same. If that's unclear, ask first. Name what would
decide the question and look for the evidence in the running app, the code, pull requests and past threads.

## Explore

Start with how Release Calendar handles something similar. Include at least one different approach, such as leaving
something out. Give each option an effort estimate. Show what helps the person choose.

| Question | Show |
|---|---|
| How should something look or move? | Use [prototype](../prototype/SKILL.md) for a comparison they can play. |
| How does a person get through several screens? | Use [prototype](../prototype/SKILL.md#a-flow-over-several-screens) for the whole flow, step by step. |
| How do the parts fit together? | Draw the parts by their project names and how they connect. Avoid sequence diagrams. |
| How do the options compare? | A short table or chart. |
| Does a technical claim hold? | A small experiment or test. |

Only when asked, have another model review the options for gaps and mistakes. Fix what holds and summarize it in a line.

The UI is being rebuilt in Solid and Tailwind. Today's React app shows what it has to do, not how it should look.

## Agree

Number the decisions and letter the options. For a prototype, lead with its link and ask for one pick per round.
Give each option one line and recommend one per decision, citing a comparable part of the app
or established practice. Use plain words, short enough to read in one go.
Decide what follows from the feature's purpose yourself and say why.

Reconsider feedback and refine the chosen option under its letter (B1, B2). If none fits, leave it for now.
Otherwise summarize the choices, what changes and what stays. Ask for confirmation if still needed.
Build only when asked. “B” selects an option. “B, go ahead” also authorizes implementation.
