import type {CalendarTO, DayTO} from '../domain/CalendarTO.ts';
import type {Specification} from '../project.ts';

export type Lane = {
    environment: string;
    color: string;
    value?: string;
    release: boolean;
    movedFrom?: string;
    movedTo?: string;
    late: boolean;
};
export type Day = DayTO & { index: number; number: number; weekday: number; lanes: Lane[] };

const laneOn = (day: DayTO, specifications: Specification[]) => (specification: Specification): Lane => {
    const {version: {environment, color}, reschedulings} = specification;
    const started = specifications.filter(({version, startDate}) => version.environment === environment && startDate <= day.date);
    const value = day.versions.filter(version => version.environment === environment)[started.indexOf(specification)]?.value;
    const release = day.releases.some(({version}) => version.environment === environment && version.value === value);
    return {
        environment, color, value, release,
        movedFrom: release ? reschedulings.find(({to}) => to === day.date)?.from : undefined,
        movedTo: reschedulings.find(({from}) => from === day.date)?.to,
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
