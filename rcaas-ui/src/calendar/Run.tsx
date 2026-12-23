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
    startsRow?: boolean;
};

const flag = (on: unknown) => on ? '' : undefined;

export default function Run(props: RunProps) {
    const lane = createMemo(() => props.day.lanes[props.lane]);
    const inUse = () => props.startsRow && lane().value !== undefined && !lane().release;
    const starts = () => !props.before?.lanes[props.lane]?.value;
    const slid = () => lane().movedFrom ? Math.min(daysBetween(lane().movedFrom!, props.day.date), props.daysBefore) : 0;
    const moved = () => lane().movedFrom ? `moved from ${formatDate(lane().movedFrom!)}`
        : lane().movedAway ? `${lane().movedAway!.value} moved to ${formatDate(lane().movedAway!.to)}` : undefined;
    const title = () => [`${lane().environment} ${lane().value ?? ''}`.trim(), moved()].filter(Boolean).join(', ');
    return (
        <span class="run" title={title()} style={{'--slid': `${slid()}`, '--room': `${props.room}`}}
              data-on={flag(lane().value)} data-first={flag(lane().release && starts() && !lane().movedFrom)}
              data-late={flag(lane().late)} data-from={flag(lane().movedAway)}
              data-other={flag(props.day.otherMonth)} data-slid={flag(slid())}
              data-start={flag(props.startsRow)} data-named={flag(props.startsRow || starts())}>
            <Show when={inUse()}>
                <Pill kind="now" environment={lane().environment} version={lane().value}/>
            </Show>
            <Show when={lane().movedAway}>
                {away => <><Pill kind="gone" environment={inUse() ? undefined : lane().environment} version={away().value}/> <Said>{`would be ${formatDate(props.day.date)}`}</Said></>}
            </Show>
            <Show when={lane().release}>
                <Pill kind="release" environment={lane().environment} version={lane().value}/> <Said>{[`on ${formatDate(props.day.date)}`, moved()].filter(Boolean).join(', ')}</Said>
            </Show>
        </span>
    );
}

const Said = (props: { children: string }) => <span class="sr-only">{props.children}</span>;
