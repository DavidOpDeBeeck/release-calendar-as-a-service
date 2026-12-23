import type {CalendarTO, DayTO} from '../domain/CalendarTO.ts';
import type {Specification} from '../project.ts';

export type Lane = {
    environment: string;
    color: string;
    value?: string;
    release: boolean;
    movedFrom?: string;
    movedAway?: { to: string; value: string };
    late: boolean;
};
export type Day = DayTO & { index: number; number: number; weekday: number; lanes: Lane[] };

const laneOn = (day: DayTO, specifications: Specification[]) => (specification: Specification): Lane => {
    const {version: {environment, color, value: first}, reschedulings} = specification;
    const started = specifications.filter(({version, startDate}) => version.environment === environment && startDate <= day.date);
    const value = day.versions.filter(version => version.environment === environment)[started.indexOf(specification)]?.value;
    const release = day.releases.some(({version}) => version.environment === environment && version.value === value);
    const to = reschedulings.find(({from}) => from === day.date)?.to;
    return {
        environment, color, value, release,
        movedFrom: release ? reschedulings.find(({to}) => to === day.date)?.from : undefined,
        movedAway: to && {to, value: value === undefined ? first : `${Number(value) + 1}`} || undefined,
        late: reschedulings.some(({from, to}) => from <= day.date && day.date < to),
    };
};

export const lanesOf = (day: DayTO, specifications: Specification[]) => specifications.map(laneOn(day, specifications));

export const daysOf = (calendar: CalendarTO, specifications: Specification[]) =>
    calendar.weeks.flatMap(({days}) => days).map((day, index): Day => ({
        ...day,
        index,
        number: Number(day.date.slice(-2)),
        weekday: index % 7,
        lanes: lanesOf(day, specifications),
    }));
