import './rows.css';
import {createMemo, createSignal, For, onSettled, Repeat} from 'solid-js';
import {formatDate, WEEKDAYS} from '../dates.ts';
import type {Day} from './lanes.ts';
import Line from './Line.tsx';
import Run from './Run.tsx';

export type Place = { month: string; left: number; top: number };

const LINES_PER_STEP = 4;

export default function Rows(props: { days: Day[]; month: string; place: Place }) {
    const [near, setNear] = createSignal<string | undefined>(undefined);
    const days = createMemo(() => props.days.filter(({otherMonth}) => !otherMonth));
    const shown = () => days().find(({today}) => today) ?? days()[0];
    const longest = () => Math.max(...shown().lanes.map(({environment}) => environment.length));
    let view!: HTMLElement;

    const aroundToday = () => {
        const today = view.querySelector<HTMLElement>('.rows-day[data-today]');
        return today ? today.offsetLeft - view.querySelector<HTMLElement>('.rows-corner')!.offsetWidth - today.offsetWidth * 2 : 0;
    };
    onSettled(() => {
        view.scrollTo({top: props.place.top, left: props.place.month === props.month ? props.place.left : aroundToday(), behavior: 'instant'});
    });
    const keepPlace = () => Object.assign(props.place, {month: props.month, left: view.scrollLeft, top: view.scrollTop});

    return (
        <section class="rows" ref={view} aria-label={formatDate(days()[0].date, {month: 'long', year: 'numeric'})}
                 style={{'--days': `${days().length}`, '--longest': `${longest()}`}} onScroll={keepPlace}>
            <div class="rows-month">
                <div class="rows-days">
                    <span class="rows-side"/>
                    <span class="rows-corner"/>
                    <For each={days()} keyed={({date}) => date}>{day => <DayColumn day={day()}/>}</For>
                </div>
                <Repeat count={shown().lanes.length}>
                    {position => (
                        <Line lane={shown().lanes[position]} position={position} order={position / LINES_PER_STEP} tabbable near={near()} setNear={setNear}>
                            <span class="rows-name" title={shown().lanes[position].environment}>
                                <b>{shown().lanes[position].environment}</b>{' '}<span>{shown().lanes[position].value ?? '–'}</span>
                            </span>
                            <div class="runs">
                                <For each={days()} keyed={({date}) => date}>
                                    {day => <Run day={day()} before={props.days[day().index - 1]} lane={position} daysBefore={day().number - 1}/>}
                                </For>
                            </div>
                        </Line>
                    )}
                </Repeat>
            </div>
        </section>
    );
}

const DayColumn = (props: { day: Day }) => (
    <div class="rows-day" data-today={props.day.today ? '' : undefined} data-weekend={props.day.weekend ? '' : undefined} data-monday={props.day.weekday ? undefined : ''}>
        <div class="rows-strip">
            <small>{WEEKDAYS[props.day.weekday].slice(0, 2)}</small>{' '}
            <time class="date" datetime={props.day.date} aria-current={props.day.today ? 'date' : undefined}>{props.day.number}</time>
        </div>
    </div>
);
