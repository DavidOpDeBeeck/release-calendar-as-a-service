import {createMemo, Show} from 'solid-js';
import {Pill} from '../controls/Pill.tsx';
import {daysBetween, formatDate} from '../dates.ts';
import type {Day} from './lanes.ts';

type RunProps = {
    day: Day;
    before?: Day;
    lane: number;
    daysBefore: number;
    room: number;
    named: boolean;
    startsRow?: boolean;
};

const MOST_DIGITS_TOGETHER = 4;
const flag = (on: unknown) => on ? '' : undefined;

export default function Run(props: RunProps) {
    const lane = createMemo(() => props.day.lanes[props.lane]);
    const inUse = () => props.startsRow && lane().value !== undefined && !lane().release;
    const starts = () => !props.before?.lanes[props.lane]?.value;
    const crowded = () => props.room === 1 && inUse() && String(lane().value).length > MOST_DIGITS_TOGETHER;
    const opens = () => props.named && !props.startsRow && starts();
    const free = () => Math.min(props.day.weekday, props.room - 1);
    const slid = () => lane().movedFrom ? Math.min(daysBetween(lane().movedFrom!, props.day.date), props.daysBefore) : 0;
    const moved = () => lane().movedFrom ? `moved from ${formatDate(lane().movedFrom!)}`
        : lane().movedAway ? `${lane().movedAway!.value} moved to ${formatDate(lane().movedAway!.to)}` : undefined;
    const title = () => [`${lane().environment} ${lane().value ?? ''}`.trim(), moved()].filter(Boolean).join(', ');
    return (
        <span class="run" title={title()} style={{'--slid': `${slid()}`, '--room': `${props.room}`, '--free': `${free()}`, '--back': `${props.day.weekday}`}}
              data-on={flag(lane().value)} data-first={flag(lane().first && !lane().movedFrom)}
              data-late={flag(lane().late)} data-from={flag(lane().movedAway)}
              data-other={flag(props.day.otherMonth)} data-slid={flag(slid())}
              data-start={flag(props.startsRow)} data-named={flag(props.named)}
              data-opens={flag(opens())} data-leads={flag(props.named && !props.startsRow && !opens())} data-tight={flag(props.room === 1)} data-crowded={flag(crowded())}>
            <Show when={inUse()}>
                <Pill kind="now" environment={lane().environment} version={lane().value}/>
            </Show>
            <Show when={lane().movedAway}>
                {away => <>
                    <span class="contents" aria-hidden="true"><Pill kind="gone" environment={inUse() ? undefined : lane().environment} version={away().value}/></span>{' '}
                    <Said>{`${lane().environment} ${away().value} would be ${formatDate(props.day.date)}, moved to ${formatDate(away().to)}`}</Said>
                </>}
            </Show>
            <Show when={lane().release}>
                <Pill kind="release" environment={lane().environment} version={lane().value}/> <Said>{[`on ${formatDate(props.day.date)}`, moved()].filter(Boolean).join(', ')}</Said>
            </Show>
        </span>
    );
}

const Said = (props: { children: string }) => <span class="sr-only">{props.children}</span>;
