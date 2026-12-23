import './thread.css';
import {For, Show} from 'solid-js';
import {colourOf} from '../colours.ts';
import {Pill, type PillKind} from './Pill.tsx';

export type Stop = { kind: PillKind; environment?: string; version?: string | number; says?: string };

export const Thread = (props: { color: string; stops: Stop[] }) => (
    <div class="thread" style={colourOf(props.color)}>
        <For each={props.stops} keyed={false}>
            {stop => (
                <div class="stop" data-kind={stop().kind}>
                    <Pill kind={stop().kind} environment={stop().environment} version={stop().version}/>{' '}
                    <Show when={stop().says}><small>{stop().says}</small></Show>
                </div>
            )}
        </For>
    </div>
);
