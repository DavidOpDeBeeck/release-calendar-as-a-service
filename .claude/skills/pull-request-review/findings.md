# Findings

Lessons to check a change against, grouped by what can bring them back. The first ones come from Guessimate's reviews and
from choosing the new look here.

## Scope and compatibility

- When porting code, check old callers' fields, switches, stub setters and exports. Drop unused additions.
- After merging `master`, carry edits from deleted paths into moved files. Check new files for conventions
  `master` added to their peers, even after a clean merge.
- When a skill promises a link, command or file format, check that it produces exactly that.
- A project is saved as JSON in one column. Check that one saved by the version before still loads, dates included.

## Web app

- Check empty, loading and failed states. Show a failed list with a way to try again.
- When old data stays up while new data loads, name what's shown, not what was asked for.
- Try links on a page that's already open as well as on a fresh load.
- Where a menu or banner overlaps something else, check what receives the click.
- A button that opens a list must also close it: the browser may close the list before the click arrives.
- Check that a row that opens doesn't move or shrink itself.
- Try long names of projects and environments, on a phone too.
- WebKit cuts off and stacks things differently. Check what opens over the page there.

## Proof

- When others should see something, the test needs a second browser that reads what the first one saved.
- Check every case the description names, including why something fails.
