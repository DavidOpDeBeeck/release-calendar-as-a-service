import './environments.css';
import {createMemo, createSignal, createUniqueId, For, Show} from 'solid-js';
import {colourOf} from '../colours.ts';
import {Button} from '../controls/Button.tsx';
import {Icon} from '../controls/Icon.tsx';
import {Pill} from '../controls/Pill.tsx';
import {nextOf, type EnvironmentsNow} from '../coming.ts';
import {formatDate} from '../dates.ts';
import {useProject} from '../project.ts';
import {useChoice} from './choice.ts';
import {OnceKnown} from './OnceKnown.tsx';

const FIND_FROM = 7;

export default function Chooser(props: { now: EnvironmentsNow }) {
    const choice = useChoice();
    const id = createUniqueId();
    const [open, setOpen] = createSignal(false);
    const [find, setFind] = createSignal('');
    let button!: HTMLButtonElement;
    let popover!: HTMLDivElement;

    const place = ({newState}: ToggleEvent) => {
        setOpen(newState === 'open');
        if (newState !== 'open') return;
        setFind('');
        const {bottom, right} = button.getBoundingClientRect();
        popover.style.setProperty('--top', `${bottom + 8}px`);
        popover.style.setProperty('--right', `${Math.max(12, document.documentElement.clientWidth - right)}px`);
    };
    const showAll = () => {
        choice.clear();
        popover.focus();
    };

    return (
        <Show when={choice.possible()}>
            <button type="button" ref={button} class="btn quiet chooser" popovertarget={id} title="Choose environments"
                    aria-label={`Choose environments, ${choice.summary()}`} aria-expanded={open() ? 'true' : 'false'}
                    data-active={choice.active() ? '' : undefined}>
                <Icon name="funnel-simple"/>
                <span class="chooser-summary">{choice.summary()}</span>
            </button>
            <div popover="auto" id={id} ref={popover} class="choose" role="dialog" aria-label="Environments" tabindex="-1" autofocus onBeforeToggle={place}>
                <Environments now={props.now} find={find()} setFind={setFind}/>
                <footer class="flex min-h-10 items-center justify-between pr-0.5 pl-2 text-[14.5px] text-muted">
                    <span>{choice.active() ? `${choice.chosen().length} of ${choice.all().length}` : `All ${choice.all().length}`} on the calendar</span>
                    <Show when={choice.active()}><Button class="small text-ink" onClick={showAll}>Show all</Button></Show>
                </footer>
            </div>
        </Show>
    );
}

function Environments(props: { now: EnvironmentsNow; find: string; setFind: (to: string) => void }) {
    const {specifications} = useProject();
    const choice = useChoice();
    const lines = createMemo(() => specifications().map(({version: {environment, color}}, line) => ({environment, color, line})));
    const found = createMemo(() => lines().filter(({environment}) => environment.toLowerCase().includes(props.find.trim().toLowerCase())));
    return <>
        <Show when={choice.all().length >= FIND_FROM}>
            <div class="control choose-find">
                <Icon name="magnifying-glass"/>
                <input type="text" autocomplete="off" aria-label="Find an environment" placeholder="Find an environment"
                       value={props.find} onInput={event => props.setFind(event.currentTarget.value)}/>
            </div>
        </Show>
        <div class="choose-list" role="group" aria-label="Environments">
            <For each={found()} keyed={({line}) => line} fallback={<p class="p-2 text-muted">Nothing is called “{props.find.trim()}”.</p>}>
                {found => <Environment {...found()} now={props.now}/>}
            </For>
        </div>
    </>;
}

function Environment(props: { environment: string; color: string; line: number; now: EnvironmentsNow }) {
    const choice = useChoice();
    const id = createUniqueId();
    return (
        <button type="button" class="btn quiet environment" style={colourOf(props.color)} title={props.environment}
                aria-label={props.environment} aria-describedby={id} aria-pressed={choice.chosen().includes(props.environment) ? 'true' : 'false'}
                onClick={() => choice.toggle(props.environment)}>
            <span class="tick"><Icon name="check"/></span>
            <b class="environment-name">{props.environment}</b>
            <span class="contents" id={id}>
                <OnceKnown><NowAndNext line={props.line} now={props.now}/></OnceKnown>
            </span>
        </button>
    );
}

function NowAndNext(props: { line: number; now: EnvironmentsNow }) {
    const environment = () => props.now.environments()[props.line];
    const next = () => nextOf(environment(), props.now.today());
    return <>
        <span class="environment-now">{environment()?.value ?? '–'}</span>{' '}
        <Show when={next()} fallback={<span class="environment-day">Nothing soon</span>}>
            {next => <>
                <span class="sr-only">next</span>{' '}
                <span class="threaded"><Pill kind="release" version={next().value}/></span>{' '}
                <span class="environment-day">{formatDate(next().date)}</span>
            </>}
        </Show>
    </>;
}
