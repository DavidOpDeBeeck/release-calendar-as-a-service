import type {CalendarTO, DayTO} from '../src/domain/CalendarTO.ts';
import type {ProjectTO, UpdateProjectTO} from '../src/domain/ProjectTO.ts';
import type {Rescheduling, SprintBasedReleaseSpecificationTO} from '../src/domain/ReleaseTO.ts';

export type Release = {
    environment: string;
    version: number;
    start: string;
    sprintLength: number;
    color: string;
    moved?: Record<string, string>;
};

type Answer = [status: number, body?: unknown];
const BROKEN: Answer = [500, [{message: 'Something went wrong'}]];
const refused = (message: string): Answer => [400, [{message}]];

export class InventedServer {
    slowness = 0;
    broken = false;
    private readonly projects = new Map<string, ProjectTO>();
    private answering = 0;

    constructor(private readonly today: string) {
    }

    add(projectId: string, name: string, releases: Release[]) {
        this.projects.set(projectId, {
            projectId,
            name,
            specifications: releases.map(({environment, version, color, start, sprintLength, moved}) => ({
                sprintBased: {
                    version: {environment, value: version, color},
                    startDate: start,
                    sprintLength,
                    reschedulings: merged(Object.entries(moved ?? {}).map(([from, to]) => ({from, to}))),
                }
            })),
        });
    }

    get busy() {
        return this.answering > 0;
    }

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
            const specifications = sent.specifications.map(({sprintBased}) => ({
                sprintBased: {...sprintBased, version: {...sprintBased.version, value: Number(sprintBased.version.value)}, sprintLength: Number(sprintBased.sprintLength)}
            }));
            const wrong = specifications.map(({sprintBased}) => whatsWrong(sprintBased)).find(Boolean);
            if (wrong) return refused(wrong);
            if (sent.name == null) return refused('PROJECT_NAME_SHOULD_NOT_BE_NULL');
            this.projects.set(projectId, {
                projectId, name: sent.name,
                specifications: specifications.map(({sprintBased}) => ({sprintBased: {...sprintBased, reschedulings: merged(sprintBased.reschedulings)}})),
            });
            return [200, {projectId}];
        }
        if (!project) return [404];
        if (part === 'calendar' && project.specifications.some(({sprintBased}) => sprintBased.sprintLength === 0)) return BROKEN;
        return [200, part === 'calendar' ? calendarOf(project, searchParams.get('yearMonth')!, this.today) : project];
    }
}

const DAY = 24 * 60 * 60 * 1000;
const dayOf = (date: string) => Date.parse(date) / DAY;
const dateOf = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const weekdayOf = (day: number) => (day + 3) % 7;

type Period = { from: number; to: number };
type Specification = SprintBasedReleaseSpecificationTO;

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

function versionOn({version, startDate, sprintLength}: Specification, moved: Period[], day: number): number | undefined {
    while (moved.some(({from, to}) => day >= from && day < to)) day--;
    if (day < dayOf(startDate)) return undefined;
    const skipped = moved.filter(({to}) => day >= to).reduce((sum, {from, to}) => sum + Math.floor((to - from) / sprintLength), 0);
    return version.value + Math.floor((day - dayOf(startDate)) / sprintLength) - skipped;
}

function releaseOn(specification: Specification, moved: Period[], day: number) {
    const now = versionOn(specification, moved, day);
    return now === versionOn(specification, moved, day - 1) ? undefined : now;
}

function periodsOf(reschedulings: Rescheduling[]) {
    const periods: Period[] = [];
    for (const {from, to} of reschedulings.map(({from, to}) => ({from: dayOf(from), to: dayOf(to)})).sort((a, b) => a.from - b.from)) {
        const last = periods.at(-1);
        if (last && from <= last.to + 1) last.to = Math.max(last.to, to);
        else periods.push({from, to});
    }
    return periods;
}

const merged = (reschedulings: Rescheduling[]) => periodsOf(reschedulings).map(({from, to}) => ({from: dateOf(from), to: dateOf(to)}));

export function whatsWrong(specification: Specification) {
    if (specification.reschedulings.some(({from, to}) => from >= to)) return 'FROM_DATE_SHOULD_BE_BEFORE_TO_DATE';
    const periods = periodsOf(specification.reschedulings);
    const early = periods.some(({from}, i) => releaseOn(specification, periods.slice(0, i), from) === undefined);
    return early ? 'RESCHEDULING_FROM_DATE_SHOULD_BE_A_RELEASE_DATE' : undefined;
}
