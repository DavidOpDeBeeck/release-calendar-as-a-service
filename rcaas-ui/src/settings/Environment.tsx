import {createUniqueId, For, onSettled, Show} from 'solid-js';
import {colourOf} from '../colours.ts';
import type {Coming} from '../coming.ts';
import {Button, IconButton} from '../controls/Button.tsx';
import {Icon} from '../controls/Icon.tsx';
import {Pill} from '../controls/Pill.tsx';
import {Thread, type Stop} from '../controls/Thread.tsx';
import {formatDate} from '../dates.ts';
import type {Specification} from '../project.ts';
import {WhenLoaded} from './WhenLoaded.tsx';

type EnvironmentProps = {
    specification: Specification;
    version?: string;
    next?: Coming;
    short: boolean;
    open: boolean;
    latest: boolean;
    toggle: () => void;
    reschedule: () => void;
    remove: () => void;
    removeRescheduling: (index: number) => void;
};

export default function Environment(props: EnvironmentProps) {
    const details = createUniqueId();
    let article!: HTMLElement;
    onSettled(() => {
        if (props.latest) article.scrollIntoView({block: 'nearest'});
    });
    return (
        <article ref={article} class={['environment rounded-2xl', props.short ? 'p-1' : 'grid grid-cols-1 gap-2.5 px-4 pt-4 pb-3']}
                 data-open={props.open ? '' : undefined} style={colourOf(props.specification.version.color)}>
            <Show when={props.short} fallback={<Line {...props}/>}>
                <Row {...props} details={details}/>
            </Show>
            <div id={details} class="environment-fold" inert={!props.open}>
                <div class="min-h-0">
                    <Details {...props}/>
                </div>
            </div>
        </article>
    );
}

function Line(props: EnvironmentProps) {
    const name = () => props.specification.version.environment;
    const stops = (): Stop[] => props.next
        ? [{kind: 'now', environment: name(), version: props.version}, {kind: 'release', version: props.next.value, says: formatDate(props.next.date)}]
        : [{kind: 'now', environment: name(), version: props.version, says: 'Nothing soon'}];
    return (
        <>
            <h3 class="sr-only">{name()}</h3>
            <WhenLoaded otherwise={<Thread color={props.specification.version.color} stops={[{kind: 'now', environment: name(), says: '\u00a0'}]}/>}>
                <Thread color={props.specification.version.color} stops={stops()}/>
            </WhenLoaded>
        </>
    );
}

const Said = (props: { children: string }) => <span class="sr-only">{props.children}</span>;

const Row = (props: EnvironmentProps & { details: string }) => (
    <h3>
        <button type="button" class="btn environment-row w-full justify-start gap-2 rounded-[10px] pr-2.5 pl-2 text-[15px] font-medium"
                aria-expanded={props.open ? 'true' : 'false'} aria-controls={props.details} onClick={() => props.toggle()}>
            <span class="size-2.5 shrink-0 rounded-full bg-(--v)"/>
            <b class="min-w-0 flex-1 truncate text-left font-narrow text-base leading-[1.3] font-bold">{props.specification.version.environment}</b>{' '}
            <WhenLoaded otherwise="">
                <Show when={props.version}><Said>in use</Said>{' '}</Show>
                <span class="font-narrow text-sm leading-none font-semibold text-muted tabular-nums">{props.version ?? '–'}</span>{' '}
                <Show when={props.next} fallback={<span class="text-sm text-muted">Nothing soon</span>}>
                    {next => (
                        <>
                            <Said>next</Said>{' '}
                            <Pill kind="release" version={next().value}/>{' '}
                            <Said>on</Said>{' '}
                            <span class="w-[5.6em] text-right text-sm text-muted tabular-nums">{formatDate(next().date)}</span>
                        </>
                    )}
                </Show>
            </WhenLoaded>
            <Icon name="caret-down"/>
        </button>
    </h3>
);

const Details = (props: EnvironmentProps) => (
    <div class={['grid', props.short ? 'gap-2 px-2.5 pt-1.5 pb-2' : 'gap-2.5']}>
        <p class="text-[15px] text-muted tabular-nums">
            Every {props.specification.sprintLength === 1 ? 'day' : `${props.specification.sprintLength} days`} since {formatDate(props.specification.startDate)}, from version {props.specification.version.value}
        </p>
        <Show when={props.specification.reschedulings.length}>
            <ul class="text-[15px]">
                <For each={props.specification.reschedulings} keyed={false}>
                    {(rescheduling, index) => (
                        <li class="flex items-center gap-2">
                            <span class="text-muted"><Icon name="arrows-left-right"/></span>
                            <span class="flex-1">Moved from {formatDate(rescheduling().from)} to <b class="font-bold">{formatDate(rescheduling().to)}</b></span>
                            <IconButton icon="x" kind="quiet" class="small" label="Delete rescheduling" onClick={event => event.detail < 2 && props.removeRescheduling(index)}/>
                        </li>
                    )}
                </For>
            </ul>
        </Show>
        <div class="-mx-1 flex justify-between">
            <Button icon="arrows-left-right" class="small" onClick={() => props.reschedule()}>Move a release</Button>
            <IconButton icon="trash" kind="danger" class="small" label={`Remove ${props.specification.version.environment}`} onClick={event => event.detail < 2 && props.remove()}/>
        </div>
    </div>
);
