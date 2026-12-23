import './rows.css';
import {createMemo, createSignal, For, onSettled, Repeat, untrack} from 'solid-js';
import {formatDate, WEEKDAYS} from '../dates.ts';
import type {Day, Lane} from './lanes.ts';
import Line from './Line.tsx';
import Run from './Run.tsx';

export type Place = { month: string; left: number; top: number };

const STEPS = 4;
const LONG_NAME = 11;

export default function Rows(props: { days: Day[]; month: string; place: Place }) {
    const [near, setNear] = createSignal<string | undefined>(undefined);
    const days = createMemo(() => props.days.filter(({otherMonth}) => !otherMonth));
    const shown = () => days().find(({today}) => today) ?? days()[0];
    const longest = () => Math.max(...shown().lanes.map(({environment}) => environment.length));
    const digits = () => Math.max(...days()[days().length - 1].lanes.map(({value}) => value?.length ?? 0));
    const month = untrack(() => props.month);
    let view!: HTMLElement;

    const aroundToday = () => {
        const today = view.querySelector<HTMLElement>('.rows-day[data-today]');
        return today ? today.offsetLeft - view.querySelector<HTMLElement>('.rows-corner')!.offsetWidth - today.offsetWidth * 2 : 0;
    };
    onSettled(() => {
        view.scrollTo({top: props.place.top, left: props.place.month === month ? props.place.left : aroundToday(), behavior: 'instant'});
    });
    const keepPlace = () => Object.assign(props.place, {month, left: view.scrollLeft, top: view.scrollTop});

    return (
        <section class="rows" ref={view} aria-label={formatDate(days()[0].date, {month: 'long', year: 'numeric'})}
                 style={{'--days': `${days().length}`, '--longest': `${longest()}`, '--digits': `${digits()}`}} onScroll={keepPlace}>
            <div class="rows-month">
                <div class="rows-days">
                    <span class="rows-side"/>
                    <span class="rows-corner"/>
                    <For each={days()} keyed={({date}) => date}>{day => <DayColumn day={day()}/>}</For>
                </div>
                <Repeat count={shown().lanes.length}>
                    {position => (
                        <Line lane={shown().lanes[position]} position={position} order={STEPS * position / shown().lanes.length} tabbable near={near()} setNear={setNear}>
                            <Name lane={shown().lanes[position]}/>
                            <div class="runs">
                                <For each={days()} keyed={({date}) => date}>
                                    {day => <Run day={day()} before={props.days[day().index - 1]} lane={position} daysBefore={day().number - 1} room={1} named={false}/>}
                                </For>
                            </div>
                        </Line>
                    )}
                </Repeat>
            </div>
        </section>
    );
}

const Name = (props: { lane: Lane }) => (
    <span class="rows-name" title={props.lane.environment} data-long={props.lane.environment.length > LONG_NAME ? '' : undefined}>
        <b>{props.lane.environment}</b>{' '}<span>{props.lane.value ?? '–'}</span>
    </span>
);

const DayColumn = (props: { day: Day }) => (
    <div class="rows-day" data-today={props.day.today ? '' : undefined} data-weekend={props.day.weekend ? '' : undefined} data-monday={props.day.weekday ? undefined : ''}>
        <div class="rows-strip">
            <small>{WEEKDAYS[props.day.weekday].slice(0, 2)}</small>{' '}
            <time class="date" datetime={props.day.date} aria-current={props.day.today ? 'date' : undefined}>{props.day.number}</time>
        </div>
    </div>
);
