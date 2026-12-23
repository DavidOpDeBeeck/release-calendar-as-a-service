import {createMemo, Show} from 'solid-js';
import {Pill} from '../controls/Pill.tsx';
import {daysBetween, formatDate} from '../dates.ts';
import type {Day} from './lanes.ts';

type RunProps = {
    day: Day;
    before?: Day;
    lane: number;
    daysBefore: number;
    startsRow?: boolean;
};

const flag = (on: unknown) => on ? '' : undefined;

export default function Run(props: RunProps) {
    const lane = createMemo(() => props.day.lanes[props.lane]);
    const first = () => lane().release && props.before && !props.before.lanes[props.lane]?.value;
    const slid = () => lane().movedFrom ? Math.min(daysBetween(lane().movedFrom!, props.day.date), props.daysBefore) : 0;
    const moved = () => lane().movedFrom ? `Moved from ${formatDate(lane().movedFrom!)}`
        : lane().movedAway ? `Moved to ${formatDate(lane().movedAway!.to)}` : undefined;
    return (
        <span class="run" title={moved()} style={{'--slid': `${slid()}`}}
              data-on={flag(lane().value)} data-first={flag(first())} data-late={flag(lane().late)} data-from={flag(lane().movedAway)}
              data-other={flag(props.day.otherMonth)} data-slid={flag(slid())} data-start={flag(props.startsRow)}>
            <Show when={props.startsRow && lane().value && !lane().release && !lane().movedAway}>
                <Pill kind="now" environment={lane().environment} version={lane().value}/>
            </Show>
            <Show when={lane().movedAway}>
                {away => <><Pill kind="gone" environment={props.startsRow ? lane().environment : undefined} version={away().value}/> <Said>{`would be ${formatDate(props.day.date)}`}</Said></>}
            </Show>
            <Show when={lane().release}>
                <Pill kind="release" environment={lane().environment} version={lane().value}/> <Said>{[`on ${formatDate(props.day.date)}`, moved()?.toLowerCase()].filter(Boolean).join(', ')}</Said>
            </Show>
        </span>
    );
}

const Said = (props: { children: string }) => <span class="sr-only">{props.children}</span>;
