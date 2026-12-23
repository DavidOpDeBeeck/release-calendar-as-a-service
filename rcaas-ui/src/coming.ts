import {createMemo} from 'solid-js';
import {findCalendar} from './api.ts';
import {lanesOf} from './calendar/lanes.ts';
import type {DayTO} from './domain/CalendarTO.ts';
import {YearMonth} from './domain/YearMonth.ts';
import {useProject} from './project.ts';

export type Coming = { date: string; value: string };
export type EnvironmentNow = { environment: string; color: string; value?: string; coming: Coming[] };

const daysOf = (id: string, month: YearMonth) => findCalendar(id, month.toFormattedString()).then(({weeks}) => weeks.flatMap(({days}) => days));

export function createEnvironmentsNow() {
    const {id, specifications, today: day} = useProject();
    const rhythms = createMemo(() => JSON.stringify(specifications()));
    const days = createMemo(async (): Promise<DayTO[]> => {
        rhythms();
        const month = YearMonth.parseDate(new Date(day()));
        const [now, after] = await Promise.all([daysOf(id(), month), daysOf(id(), month.next())]);
        return [...now, ...after.filter(({date}) => date > now[now.length - 1].date)];
    });
    const today = () => (days().find(({today}) => today) ?? days().find(({otherMonth}) => !otherMonth))!.date;
    const environments = createMemo(() => {
        const from = days()
            .map((day, i, all) => ({date: day.date, lanes: lanesOf(day, specifications(), all[i - 1])}))
            .filter(({date}) => date >= today());
        return specifications().map(({version: {environment, color}}, lane): EnvironmentNow => ({
            environment,
            color,
            value: from[0].lanes[lane].value,
            coming: from.filter(({lanes}) => lanes[lane].release).map(({date, lanes}) => ({date, value: lanes[lane].value!})),
        }));
    });
    return {today, environments};
}
export type EnvironmentsNow = ReturnType<typeof createEnvironmentsNow>;

export const nextOf = (environment: EnvironmentNow | undefined, today: string) => environment?.coming.find(({date}) => date > today);
