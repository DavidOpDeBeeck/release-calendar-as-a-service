import {Show} from 'solid-js';

export type PillKind = 'now' | 'release';

export const Pill = (props: { kind: PillKind; environment?: string; version?: string | number }) => (
    <span class="pill" data-kind={props.kind}>
        <Show when={props.environment}><span class="pill-name">{props.environment}</span>{' '}</Show>
        <Show when={props.version !== undefined}><b>{props.version}</b></Show>
    </span>
);
