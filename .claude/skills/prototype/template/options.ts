// The prototype's title, date, scenes and rounds: replace this example. Earlier rounds stay; a new round goes last.
import type {Prototype, Release, Scene} from './types.ts';

const environments: Release[] = [
  {environment: 'TST', version: 118, start: '2026-11-04', sprintLength: 14, color: 'blue'},
  {environment: 'ACC', version: 117, start: '2026-11-11', sprintLength: 14, color: 'orange'},
  {environment: 'PRD', version: 116, start: '2026-11-18', sprintLength: 14, color: 'green', moved: {'2027-01-13': '2027-01-15'}},
];

const scenes: Record<string, Scene> = {
  'Three environments': {
    releases: environments,
    play: async calendar => {
      await calendar.wait(1200);
      calendar.tap('Go to next month');
      await calendar.wait(1200);
      calendar.tap('Today');
    }
  },
  'One environment': {releases: environments.slice(2)},
  'Nothing yet': {},
};

export const prototype: Prototype = {
  title: 'Versions on the calendar',
  today: '2027-01-14',
  scenes,
  rounds: [
    {
      title: 'Days without a release',
      recommended: 'A',
      options: [
        {id: 'Today', note: 'Versions when you point at a day'},
        {id: 'A', note: 'Only the releases'},
        {id: 'B', note: 'Every version, on every day'},
      ]
    },
  ]
};
