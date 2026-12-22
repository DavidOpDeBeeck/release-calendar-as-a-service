// The server, invented and in the browser: it answers the app as the real one does, and a scene can press what you'd press.
import type {CalendarTO, DayTO} from '../domain/CalendarTO.ts';
import type {ProjectTO, UpdateProjectTO} from '../domain/ProjectTO.ts';
import type {Rescheduling, SprintBasedReleaseSpecificationTO} from '../domain/ReleaseTO.ts';
import type {Scene} from './types.ts';

export const PROJECT = 'calendar';
type Answer = [status: number, body?: unknown];
const BROKEN: Answer = [500, [{message: 'Something went wrong'}]];

export class InventedServer {
  /** A scene can change these two while it plays. */
  slowness: number;
  broken: boolean;
  private readonly projects = new Map<string, ProjectTO>();
  private stopped = false;
  private answering = 0;

  constructor(readonly scene: Scene, private readonly today: string) {
    this.slowness = scene.slowness ?? 0;
    this.broken = scene.broken ?? false;
    this.projects.set(PROJECT, {
      projectId: PROJECT,
      name: scene.name ?? 'Webshop',
      specifications: (scene.releases ?? []).map(({environment, version, color, start, sprintLength, moved}) => ({
        sprintBased: {
          version: {environment, value: String(version), color},
          startDate: start,
          sprintLength,
          reschedulings: Object.entries(moved ?? {}).map(([from, to]) => ({from, to})),
        }
      })),
    });
  }

  // What a scene can do

  /** On the clock of the pane. A scene that's being replayed stops here. */
  wait(ms: number) {
    return new Promise<void>(resolve => setTimeout(() => this.stopped || resolve(), ms));
  }

  /** You press the button or link with this name, as a screen reader says it: `tap('Today')`, `tap('Show settings')`. */
  tap(name: string) {
    find('button, a, [role=button], [role=option], [role=radio], [role=switch], [role=tab]', name).click();
  }

  /** You fill in the field with this name: `fill('Environment', 'TST')`, `fill('Start Date', '2027-01-13')`. */
  fill(name: string, value: string) {
    const field = find('input, textarea, select', name);
    // React, in today's app, only notices a value that's set around it
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
    for (const type of ['input', 'change']) field.dispatchEvent(new Event(type, {bubbles: true}));
  }

  /** You press a key: `press('ArrowRight')`. */
  press(key: string) {
    const target = document.activeElement ?? document.body;
    for (const type of ['keydown', 'keyup']) target.dispatchEvent(new KeyboardEvent(type, {key, code: key, bubbles: true, cancelable: true}));
  }

  // What the app asks

  async answer(request: Request): Promise<Response> {
    this.answering++;
    try {
      const sent = request.method === 'GET' ? undefined : await request.json();
      if (this.slowness) await new Promise(resolve => setTimeout(resolve, this.slowness));
      const [status, body] = this.broken ? BROKEN : this.handle(request.method, new URL(request.url), sent);
      return new Response(body === undefined ? null : JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});
    } finally {
      this.answering--;
    }
  }

  get busy() {
    return this.answering > 0;
  }

  /** The pane plays something else. */
  stop() {
    this.stopped = true;
  }

  private handle(method: string, {pathname, searchParams}: URL, sent: UpdateProjectTO): Answer {
    const [projectId = '', part] = pathname.replace('/api/v1/projects', '').split('/').filter(Boolean);
    const project = this.projects.get(projectId);
    if (method === 'POST') {
      if (sent.name == null) return refused('PROJECT_NAME_SHOULD_NOT_BE_NULL');
      const created = `${sent.name.toLowerCase().replace(/\P{Alphabetic}/gu, '')}-robin-robin`;
      this.projects.set(created, {projectId: created, name: sent.name, specifications: []});
      return [201, {projectId: created}];
    }
    if (method === 'PUT') {
      if (!project) return BROKEN;
      const specifications = sent.specifications.map(({sprintBased}) => ({sprintBased: {...sprintBased, sprintLength: Number(sprintBased.sprintLength)}}));
      const wrong = specifications.map(({sprintBased}) => whatsWrong(sprintBased)).find(Boolean);
      if (wrong) return refused(wrong);
      if (sent.name == null) return refused('PROJECT_NAME_SHOULD_NOT_BE_NULL');
      this.projects.set(projectId, {projectId, name: sent.name, specifications});
      return [200, {projectId}];
    }
    if (!project) return [404];
    return [200, part === 'calendar' ? calendarOf(project, searchParams.get('yearMonth')!, this.today) : project];
  }
}

const refused = (message: string): Answer => [400, [{message}]];

function find(kind: string, name: string) {
  const all = [...document.querySelectorAll<HTMLElement>(kind)].filter(element => !element.closest('[inert], [aria-hidden=true], [data-aria-hidden=true]'));
  const names = (element: HTMLElement) => [
    element.getAttribute('aria-label'), element.title, element.innerText,
    ...[...(element as HTMLInputElement).labels ?? []].map(label => label.innerText), element.getAttribute('placeholder')
  ].map(text => text?.trim() ?? '');
  const found = all.find(element => names(element).includes(name)) ?? all.find(element => names(element).some(text => text.startsWith(name)));
  if (!found) throw new Error(`Nothing here is called "${name}". There is: ${all.map(element => names(element).find(Boolean)).join(' · ')}`);
  return found;
}

// The calendar, by the rules in rcaas-api/core/domain. Days are counted, so a date is a number.

const DAY = 24 * 60 * 60 * 1000;
const dayOf = (date: string) => Date.parse(date) / DAY;
const dateOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
/** Monday is 0. */
const weekdayOf = (day: number) => (day + 3) % 7;

type Period = { from: number; to: number };
type Specification = SprintBasedReleaseSpecificationTO;

/** The calendar of a month such as `2027-1`: six weeks, whatever the month. */
export function calendarOf(project: ProjectTO, yearMonth: string, today: string): CalendarTO {
  const [year, month] = yearMonth.split('-');
  const first = `${year}-${month.padStart(2, '0')}-01`;
  const monday = dayOf(first) - weekdayOf(dayOf(first));
  const specifications = project.specifications.map(({sprintBased}) => ({sprintBased, moved: periodsOf(sprintBased.reschedulings)}));
  const dayAt = (day: number): DayTO => {
    const versionsBy = (on: typeof versionOn) => specifications.flatMap(({sprintBased, moved}) => {
      const value = on(sprintBased, moved, day);
      return value === undefined ? [] : {...sprintBased.version, value: String(value)};
    });
    return {
      date: dateOf(day),
      weekend: weekdayOf(day) > 4,
      otherMonth: dateOf(day).slice(0, 7) !== first.slice(0, 7),
      today: dateOf(day) === today,
      versions: versionsBy(versionOn),
      releases: versionsBy(releaseOn).map(version => ({version})),
    };
  };
  return {weeks: Array.from({length: 6}, (_, week) => ({days: Array.from({length: 7}, (_, day) => dayAt(monday + 7 * week + day))}))};
}

/** From a rescheduled date until the new one, the version from before stays. */
function versionOn({version, startDate, sprintLength}: Specification, moved: Period[], day: number): number | undefined {
  while (moved.some(({from, to}) => day >= from && day < to)) day--;
  if (day < dayOf(startDate)) return undefined;
  const skipped = moved.filter(({to}) => day >= to).reduce((sum, {from, to}) => sum + Math.floor((to - from) / sprintLength), 0);
  return Number(version.value) + Math.floor((day - dayOf(startDate)) / sprintLength) - skipped;
}

function releaseOn(specification: Specification, moved: Period[], day: number) {
  const now = versionOn(specification, moved, day);
  return now === versionOn(specification, moved, day - 1) ? undefined : now;
}

/** Reschedulings that touch or overlap are one. */
function periodsOf(reschedulings: Rescheduling[]) {
  const periods: Period[] = [];
  for (const {from, to} of reschedulings.map(({from, to}) => ({from: dayOf(from), to: dayOf(to)})).sort((a, b) => a.from - b.from)) {
    const last = periods.at(-1);
    if (last && from <= last.to + 1) last.to = Math.max(last.to, to);
    else periods.push({from, to});
  }
  return periods;
}

export function whatsWrong(specification: Specification) {
  if (specification.reschedulings.some(({from, to}) => from >= to)) return 'FROM_DATE_SHOULD_BE_BEFORE_TO_DATE';
  const periods = periodsOf(specification.reschedulings);
  const early = periods.some(({from}, i) => releaseOn(specification, periods.slice(0, i), from) === undefined);
  return early ? 'RESCHEDULING_FROM_DATE_SHOULD_BE_A_RELEASE_DATE' : undefined;
}
