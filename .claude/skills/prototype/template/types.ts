import type {InventedServer} from './server.ts';

/** Something that's released every so many days, each time with the next version. */
export type Release = {
  environment: string;
  /** The version of the first release, on `start`. */
  version: number;
  start: string;
  sprintLength: number;
  /** One of the colours in the app's own list. */
  color: string;
  /** Rescheduled releases, from one date to a later one: `{'2027-01-13': '2027-01-15'}`. */
  moved?: Record<string, string>;
};

/** The invented project as it is at the start, and what happens then. */
export type Scene = {
  /** What there is to see or do. */
  note?: string;
  /** Where the app opens: the calendar of the project. `/` is the start page, and `/gone` a project that isn't there. */
  path?: string;
  /** What the project is called. */
  name?: string;
  releases?: Release[];
  /** What this browser remembers from last time, such as `{showVersionsForEachDay: 'true'}`. */
  remembers?: Record<string, string>;
  /** How long the server takes to answer. */
  slowness?: number;
  /** The server answers everything with an error. */
  broken?: boolean;
  /** Runs again with every replay. */
  play?: (calendar: InventedServer) => Promise<void>;
};

/** `Today` is the app as it is, in React. Any other ID is the new UI. */
export type Option = { id: string; note: string };
/** `scenes`: only these, when the others don't matter for this question. */
export type Round = { title: string; recommended: string; options: Option[]; scenes?: string[] };
/** `today`: the date it is in every scene, so a link still shows the same next month. */
export type Prototype = { title: string; today: string; scenes: Record<string, Scene>; rounds: Round[] };
