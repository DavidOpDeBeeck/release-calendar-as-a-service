import './rows.css';
import {createEffect, createMemo, createSignal, For, onSettled, Repeat, Show, untrack} from 'solid-js';
import {addDays, daysBetween, formatDate, WEEKDAYS} from '../dates.ts';
import {YearMonth} from '../domain/YearMonth.ts';
import {useChoice} from '../environments/choice.ts';
import {useProject} from '../project.ts';
import type {Day, Lane} from './lanes.ts';
import Line from './Line.tsx';
import {createMonths, type LoadedMonth} from './months.ts';
import {draggable, glide, holdRow, movesLittle} from './moving.ts';
import Run from './Run.tsx';

export type Place = { month: string; day: string; part: number; top: number };

const STEPS = 4;
const LONG_NAME = 5.8;
const REACH = 120;
const LONGEST_MONTH = 31;
const RESTS_AFTER = 150;
const GLIDES_ON = 220;

const widthOf = (name: string) => [...name].reduce((width, letter) => width + (letter === ' ' ? .25 : /[\p{Lu}\p{N}]/u.test(letter) ? .67 : .56), 0);

export default function Rows(props: { days: Day[]; place: Place; arrived: () => void }) {
    const {month, look, stay, moveMonthsWith} = useProject();
    const choice = useChoice();
    const opened = untrack(month);
    const first = opened.plus(-REACH).firstDay();
    const all = daysBetween(first, opened.plus(REACH).firstDay());
    const from = (month: YearMonth) => daysBetween(first, month.firstDay());

    const [near, setNear] = createSignal<string | undefined>(undefined);
    const [at, setAt] = createSignal(opened);
    const [fits, setFits] = createSignal(false);
    const months = createMonths(() => props.days, at);
    const drawn = createMemo(() => [at().previous(), at(), at().next()]);
    const loaded = createMemo(() => drawn().map(months.of).filter(month => month !== undefined));
    const today = createMemo((before?: string) => loaded().flatMap(({days}) => days).find(({today}) => today)?.date ?? before);
    const lanes = createMemo((): Lane[] => {
        const days = months.of(at())?.days;
        if (days) return (days.find(({today}) => today) ?? days[0]).lanes;
        return months.specifications().map(({version: {environment, color}}) => ({environment, color, release: false, first: false, late: false}));
    });
    const longest = () => Math.max(...lanes().map(({environment}) => widthOf(environment)));
    const digits = createMemo<number>((before = 0) => Math.max(before, ...loaded().flatMap(({days}) => days[days.length - 1].lanes.map(({value}) => value?.length ?? 0))));

    let view!: HTMLElement;
    let dayWidth = 1;
    let shown = opened;
    let aim: YearMonth | undefined;
    let stopGliding: (() => void) | undefined;
    let letRowGo: (() => void) | undefined;
    let rests: ReturnType<typeof setTimeout> | undefined;
    let isOpen = false;

    const daysInView = () => (view.clientWidth - view.querySelector<HTMLElement>('.rows-corner')!.offsetWidth) / dayWidth;
    const measure = () => {
        const days = view.querySelector<HTMLElement>('.rows-month')!;
        dayWidth = days.getBoundingClientRect().width / Number(days.dataset.days);
        setFits(daysInView() + .1 >= LONGEST_MONTH);
    };
    const position = () => view.scrollLeft / dayWidth;
    const wholeDay = (day: number) => Math.abs(day - Math.round(day)) * dayWidth < 1 ? Math.round(day) : day;
    const moveTo = (day: number) => view.scrollTo({left: day * dayWidth, behavior: 'instant'});
    const startOf = (month: YearMonth) => {
        const now = new Date();
        const isNow = month.toFormattedString() === YearMonth.parseDate(now).toFormattedString();
        return from(month) + (isNow && daysInView() + .1 < month.length() ? Math.max(0, now.getDate() - 3) : 0);
    };

    const mostSeen = (left: number) => {
        const right = left + daysInView();
        const start = YearMonth.of(addDays(first, Math.floor(left))!);
        const daysSeen = (month: YearMonth) => Math.min(right, from(month) + month.length()) - Math.max(left, from(month));
        return [start, start.next(), start.plus(2)].reduce((most, month) => daysSeen(month) > daysSeen(most) + .1 ? month : most);
    };
    const keepPlace = () => {
        if (!view.isConnected) return;
        const left = Math.max(0, wholeDay(position()));
        shown = mostSeen(left);
        if (shown.toFormattedString() !== at().toFormattedString()) setAt(shown);
        look(aim ?? shown);
        Object.assign(props.place, {month: shown.toFormattedString(), day: addDays(first, Math.floor(left)), part: left % 1, top: view.scrollTop});
        clearTimeout(rests);
        rests = setTimeout(() => stay(shown), RESTS_AFTER);
    };

    const halt = () => {
        stopGliding?.();
        stopGliding = aim = undefined;
    };
    const glideTo = (day: number) => {
        stopGliding?.();
        const left = position();
        if (movesLittle()) {
            moveTo(day);
            halt();
            return keepPlace();
        }
        stopGliding = glide(left, day, Math.min(620, 300 + Math.abs(day - left) * dayWidth * .22), moveTo, halt);
    };
    const goTo = (to: (month: YearMonth) => YearMonth) => {
        aim = to(aim ?? shown);
        look(aim);
        glideTo(startOf(aim));
    };
    const letGo = (speed: number) => {
        if (speed && !movesLittle()) glideTo(position() + speed * GLIDES_ON / dayWidth);
    };

    createEffect(() => ({all: choice.all(), shown: choice.all().filter(choice.shows)}), (now, before) => {
        if (!before || `${now.all}` !== `${before.all}` || `${now.shown}` === `${before.shown}`) return;
        const rows = untrack(lanes).map(({environment}) => environment);
        const kept = rows.findIndex(name => now.shown.includes(name) && before.shown.includes(name));
        const row = view.querySelector<HTMLElement>(`[data-position="${kept}"]`);
        if (!row) return;
        const shownIn = (rows: string[]) => rows.filter(name => now.shown.includes(name)).length;
        letRowGo?.();
        letRowGo = holdRow(view, row, shownIn(rows.slice(0, kept)), shownIn(rows));
    });

    const interrupt = () => {
        letRowGo?.();
        halt();
    };
    onSettled(() => {
        measure();
        const {place} = props;
        const isSame = place.month === opened.toFormattedString();
        moveTo(isSame ? daysBetween(first, place.day) + place.part : startOf(opened));
        view.scrollTop = place.top;
        keepPlace();
        isOpen = true;
        props.arrived();

        const resized = new ResizeObserver(() => {
            if (!view.isConnected) return;
            const day = daysBetween(first, place.day) + place.part;
            measure();
            if (Math.abs(position() - day) * dayWidth > 1) moveTo(day);
        });
        resized.observe(view);
        resized.observe(view.querySelector('.rows-all')!);
        view.addEventListener('pointerdown', interrupt);
        view.addEventListener('wheel', interrupt, {passive: true});
        const stopDragging = draggable(view, pixels => view.scrollLeft += pixels, letGo);
        const stopMoving = moveMonthsWith(goTo);
        return () => {
            const last = aim ?? shown;
            interrupt();
            clearTimeout(rests);
            resized.disconnect();
            stopDragging();
            stopMoving(last);
        };
    });

    return (
        <section class="rows" ref={view} aria-label={formatDate(at().firstDay(), {month: 'long', year: 'numeric'})} data-fits={fits() ? '' : undefined}
                 style={{'--all': `${all}`, '--longest': `${longest()}`, '--digits': `${digits()}`}} onScroll={keepPlace}>
            <div class="rows-all">
                <div class="rows-days">
                    <span class="rows-side"/>
                    <span class="rows-corner"/>
                    <For each={drawn()} keyed={month => month.toFormattedString()}>
                        {month => <MonthDays month={month()} from={from(month())} today={today()}/>}
                    </For>
                </div>
                <Repeat count={lanes().length}>
                    {position => (
                        <Line lane={lanes()[position]} position={position} order={STEPS * position / lanes().length} tabbable near={near()} setNear={setNear}>
                            <Name lane={lanes()[position]}/>
                            <For each={drawn()} keyed={month => month.toFormattedString()}>
                                {month => (
                                    <Show when={months.of(month())}>
                                        {loaded => <Runs month={loaded()} from={from(month())} lane={position} opening={!isOpen}/>}
                                    </Show>
                                )}
                            </For>
                        </Line>
                    )}
                </Repeat>
            </div>
        </section>
    );
}

const Name = (props: { lane: Lane }) => (
    <span class="rows-name" title={props.lane.environment} data-long={widthOf(props.lane.environment) > LONG_NAME ? '' : undefined}>
        <b>{props.lane.environment}</b>{' '}<span>{props.lane.value ?? '–'}</span>
    </span>
);

const Runs = (props: { month: LoadedMonth; from: number; lane: number; opening: boolean }) => (
    <div class="runs" data-opening={props.opening ? '' : undefined} style={{'--from': `${props.from}`, '--days': `${props.month.days.length}`}}>
        <For each={props.month.days} keyed={({date}) => date}>
            {day => <Run day={day()} before={props.month.all[day().index - 1]} lane={props.lane} daysBefore={day().number - 1} room={1} named={false}/>}
        </For>
    </div>
);

function MonthDays(props: { month: YearMonth; from: number; today?: string }) {
    const days = createMemo(() => Array.from({length: props.month.length()}, (_, index) => {
        const date = addDays(props.month.firstDay(), index)!;
        return {date, number: index + 1, weekday: (new Date(date).getUTCDay() + 6) % 7};
    }));
    return (
        <div class="rows-month" data-days={days().length} style={{'--from': `${props.from}`, '--days': `${days().length}`}}>
            <For each={days()} keyed={({date}) => date}>
                {day => (
                    <div class="rows-day" data-today={day().date === props.today ? '' : undefined} data-weekend={day().weekday > 4 ? '' : undefined}
                         data-monday={day().weekday ? undefined : ''} data-first={day().number === 1 ? '' : undefined}>
                        <div class="rows-strip">
                            <small>{day().number === 1 ? props.month.getMonthName().slice(0, 3) : WEEKDAYS[day().weekday].slice(0, 2)}</small>{' '}
                            <time class="date" datetime={day().date} aria-current={day().date === props.today ? 'date' : undefined}>{day().number}</time>
                        </div>
                    </div>
                )}
            </For>
        </div>
    );
}
