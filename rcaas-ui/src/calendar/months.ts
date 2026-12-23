import {createEffect, createSignal, untrack} from 'solid-js';
import {findCalendar} from '../api.ts';
import {YearMonth} from '../domain/YearMonth.ts';
import {useProject, type Specification} from '../project.ts';
import {daysOf, type Day} from './lanes.ts';

const AROUND = [0, 1, -1, 2, -2];

export type LoadedMonth = { all: Day[]; days: Day[] };
type Loaded = { specifications: Specification[]; today: string; asked: Set<string>; months: Record<string, LoadedMonth> };

const add = (loaded: Loaded, all: Day[]): Loaded => {
    const days = all.filter(({otherMonth}) => !otherMonth);
    return {...loaded, months: {...loaded.months, [YearMonth.of(days[0].date).toFormattedString()]: {all, days}}};
};

export function createMonths(current: () => Day[], at: () => YearMonth) {
    const {id, today, specifications} = useProject();
    const [loaded, setLoaded] = createSignal(untrack(() =>
        add({specifications: specifications(), today: today(), asked: new Set(), months: {}}, current())));

    createEffect(() => [current(), specifications(), today()] as const, ([days, specifications, today]) => {
        setLoaded(before => add(before.specifications === specifications && before.today === today ? before
            : {specifications, today, asked: new Set(), months: {}}, days));
    }, {defer: true});

    createEffect(() => [at(), loaded()] as const, ([at, {specifications, asked, months}]) => {
        for (const month of AROUND.map(months => at.plus(months).toFormattedString())) {
            if (months[month] || asked.has(month)) continue;
            asked.add(month);
            findCalendar(id(), month).then(
                calendar => setLoaded(before => before.asked === asked ? add(before, daysOf(calendar, specifications)) : before),
                () => setTimeout(() => asked.delete(month), 1000));
        }
    });

    return {
        of: (month: YearMonth): LoadedMonth | undefined => loaded().months[month.toFormattedString()],
        specifications: () => loaded().specifications,
    };
}
