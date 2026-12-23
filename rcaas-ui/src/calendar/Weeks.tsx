import {createMemo, For, Repeat} from 'solid-js';
import {colourOf} from '../colours.ts';
import {formatDate, WEEKDAYS} from '../dates.ts';
import type {Day} from './lanes.ts';
import Run from './Run.tsx';

export default function Weeks(props: { days: Day[] }) {
    const rows = createMemo(() => [0, 1, 2, 3, 4, 5].filter(row => weekOf(props.days, row).some(({otherMonth}) => !otherMonth)));
    return <>
        <div class="weekdays">
            <For each={WEEKDAYS}>{name => <span>{name.slice(0, 3)}</span>}</For>
        </div>
        <div class="weeks">
            <For each={rows()}>{row => <Week days={props.days} row={row}/>}</For>
        </div>
    </>;
}

const weekOf = (days: Day[], row: number) => days.slice(row * 7, row * 7 + 7);

function Week(props: { days: Day[]; row: number }) {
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
        <section class="week" style={{'--row': `${props.row}`}} aria-label={`Week of ${formatDate(week()[0].date, {day: 'numeric', month: 'long'})}`}>
            <div class="week-days">
                <For each={week()} keyed={({date}) => date}>{day => <DayColumn day={day()}/>}</For>
            </div>
            <Repeat count={lanes().length}>
                {lane => (
                    <div class="lane" role="group" aria-label={lanes()[lane].environment} aria-hidden={week().some(({lanes}) => lanes[lane].value !== undefined || lanes[lane].movedAway) ? undefined : 'true'} style={colourOf(lanes()[lane].color)}>
                        <For each={week()} keyed={({date}) => date}>
                            {day => <Run day={day()} before={props.days[day().index - 1]} lane={lane} daysBefore={day().weekday} room={daysUntilNext(lane, day().weekday)} named={namedOn(lane) === day().weekday} startsRow={!day().weekday}/>}
                        </For>
                    </div>
                )}
            </Repeat>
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
