import {createEffect, createMemo, createSignal, onSettled} from 'solid-js';

const REST = 6000;

export type Line = { environment: string; color: string; every: number; first: number; version: number };
export const LINES: Line[] = [
    {environment: 'TST', color: 'blue', every: 7, first: 3, version: 124},
    {environment: 'ACC', color: 'orange', every: 14, first: 6, version: 122},
    {environment: 'PRD', color: 'green', every: 14, first: 11, version: 120},
];

export const versionOn = ({first, every, version}: Line, day: number) => version + Math.floor((day - first) / every);

const releaseFrom = (day: number) => (line: Line) => {
    const on = line.first + Math.max(0, Math.ceil((day - line.first) / line.every)) * line.every;
    return {environment: line.environment, color: line.color, version: versionOn(line, on), day: on};
};
const nextFrom = (day: number) => LINES.map(releaseFrom(day)).reduce((one, other) => other.day < one.day ? other : one);

export function createDays(still: () => boolean) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const [today, setToday] = createSignal(0);
    const [quiet, setQuiet] = createSignal(document.hidden || reducedMotion.matches);

    onSettled(() => {
        const look = () => void setQuiet(document.hidden || reducedMotion.matches);
        document.addEventListener('visibilitychange', look);
        reducedMotion.addEventListener('change', look);
        return () => {
            document.removeEventListener('visibilitychange', look);
            reducedMotion.removeEventListener('change', look);
        };
    });

    const moving = createMemo(() => !still() && !quiet());
    createEffect(moving, moving => {
        if (!moving) return;
        const timer = setInterval(() => setToday(day => nextFrom(day + 1).day), REST);
        return () => clearInterval(timer);
    });

    const next = createMemo(() => nextFrom(today()));
    const when = () => {
        const days = next().day - today();
        return ['today', 'tomorrow'][days] ?? `in ${days} days`;
    };
    return {today, next, when};
}
export type Days = ReturnType<typeof createDays>;
