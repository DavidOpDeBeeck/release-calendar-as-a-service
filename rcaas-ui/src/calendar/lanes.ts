import type {CalendarTO, DayTO} from '../domain/CalendarTO.ts';
import type {Specification} from '../project.ts';

export type Lane = {
    environment: string;
    color: string;
    value?: string;
    release: boolean;
    first: boolean;
    movedFrom?: string;
    movedAway?: { to: string; value: string };
    late: boolean;
};
export type Day = DayTO & { index: number; number: number; weekday: number; lanes: Lane[] };

const dayAfter = (date: string) => new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10);

const firstDayOf = ({startDate, reschedulings}: Specification) => reschedulings
    .toSorted((one, other) => one.from.localeCompare(other.from))
    .reduce((first, {from, to}) => {
        const movesIt = first === startDate ? from === startDate : from <= dayAfter(first);
        return movesIt && to > first ? to : first;
    }, startDate);

const valueOn = (day: DayTO, specification: Specification, specifications: Specification[]) => {
    const {environment} = specification.version;
    const started = specifications.filter(each => each.version.environment === environment && firstDayOf(each) <= day.date);
    return day.versions.filter(version => version.environment === environment)[started.indexOf(specification)]?.value;
};

const laneOn = (day: DayTO, specifications: Specification[], before?: DayTO) => (specification: Specification): Lane => {
    const {version: {environment, color, value: first}, reschedulings} = specification;
    const value = valueOn(day, specification, specifications);
    const release = before ? value !== valueOn(before, specification, specifications) : day.releases.some(({version}) => version.environment === environment && version.color === color && version.value === value);
    const to = reschedulings.find(({from}) => from === day.date)?.to;
    return {
        environment, color, value, release,
        first: day.date === firstDayOf(specification),
        movedFrom: release ? reschedulings.find(({to}) => to === day.date)?.from : undefined,
        movedAway: to && {to, value: value === undefined ? `${first}` : `${Number(value) + 1}`} || undefined,
        late: reschedulings.some(({from, to}) => from <= day.date && day.date < to),
    };
};

export const lanesOf = (day: DayTO, specifications: Specification[], before?: DayTO) => specifications.map(laneOn(day, specifications, before));

export const daysOf = (calendar: CalendarTO, specifications: Specification[]) =>
    calendar.weeks.flatMap(({days}) => days).map((day, index, days): Day => ({
        ...day,
        index,
        number: Number(day.date.slice(-2)),
        weekday: index % 7,
        lanes: lanesOf(day, specifications, days[index - 1]),
    }));
