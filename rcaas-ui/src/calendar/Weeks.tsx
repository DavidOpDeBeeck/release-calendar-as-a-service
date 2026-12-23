import {createMemo, createSignal, For} from 'solid-js';
import {formatDate, WEEKDAYS} from '../dates.ts';
import {useChoice} from '../environments/choice.ts';
import type {Day} from './lanes.ts';
import Line, {type Near} from './Line.tsx';
import Run from './Run.tsx';

export default function Weeks(props: { days: Day[] }) {
    const [near, setNear] = createSignal<string | undefined>(undefined);
    const rows = createMemo(() => [0, 1, 2, 3, 4, 5].filter(row => weekOf(props.days, row).some(({otherMonth}) => !otherMonth)));
    const choice = useChoice();
    const lines = createMemo((before: number[] = []) => props.days[0].lanes.flatMap(({environment}, line) => before.includes(line) || choice.shows(environment) ? [line] : []));
    const isEmpty = (lane: number, row: number) => !weekOf(props.days, row).some(({lanes}) => lanes[lane].value !== undefined || lanes[lane].movedAway);
    const firstRows = createMemo(() => props.days[0].lanes.map((_, lane) => rows().find(row => !isEmpty(lane, row))));
    return <>
        <div class="weekdays">
            <For each={WEEKDAYS}>{name => <span>{name.slice(0, 3)}</span>}</For>
        </div>
        <div class="weeks">
            <For each={rows()}>{row => <Week days={props.days} row={row} lines={lines()} isEmpty={lane => isEmpty(lane, row)} startsIn={lane => firstRows()[lane] === row} near={near()} setNear={setNear}/>}</For>
        </div>
    </>;
}

const weekOf = (days: Day[], row: number) => days.slice(row * 7, row * 7 + 7);

type WeekProps = Near & { days: Day[]; row: number; lines: number[]; isEmpty: (lane: number) => boolean; startsIn: (lane: number) => boolean };

function Week(props: WeekProps) {
    const week = createMemo(() => weekOf(props.days, props.row));
    const lanes = () => week()[0].lanes;
    const daysUntilNext = (lane: number, after: number) => {
        const next = week().findIndex(({weekday, lanes}) => weekday > after && (lanes[lane].release || lanes[lane].movedAway));
        return (next < 0 ? 7 : next) - after;
    };
    const shownOn = (lane: number) => week().filter(({weekday, lanes}) => lanes[lane].release || lanes[lane].movedAway || (!weekday && lanes[lane].value !== undefined));
    const namedOn = (lane: number) => {
        const [first, ...others] = shownOn(lane);
        const roomy = first?.weekday ? first : [first, ...others].find(day => day && daysUntilNext(lane, day.weekday) > 1);
        return (roomy ?? first)?.weekday;
    };
    return (
        <section class="week" aria-label={`Week of ${formatDate(week()[0].date, {day: 'numeric', month: 'long'})}`}>
            <div class="week-days">
                <For each={week()} keyed={({date}) => date}>{day => <DayColumn day={day()}/>}</For>
            </div>
            <For each={props.lines}>
                {lane => (
                    <Line lane={lanes()[lane]} position={lane} order={props.row} tabbable={props.startsIn(lane)} empty={props.isEmpty(lane)}
                          near={props.near} setNear={props.setNear}>
                        <For each={week()} keyed={({date}) => date}>
                            {day => <Run day={day()} before={props.days[day().index - 1]} lane={lane} daysBefore={day().weekday} room={daysUntilNext(lane, day().weekday)} named={namedOn(lane) === day().weekday} startsRow={!day().weekday}/>}
                        </For>
                    </Line>
                )}
            </For>
        </section>
    );
}

const DayColumn = (props: { day: Day }) => (
    <div class="day" data-weekend={props.day.weekend ? '' : undefined} data-other={props.day.otherMonth ? '' : undefined}>
        <div class="day-strip">
            <time class="date" datetime={props.day.date} aria-current={props.day.today ? 'date' : undefined}>{props.day.number}</time>
        </div>
    </div>
);
