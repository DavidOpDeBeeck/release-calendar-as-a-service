import {createMemo, For, Show} from 'solid-js';
import {colourOf} from '../colours.ts';
import {nextOf, type EnvironmentNow, type EnvironmentsNow} from '../coming.ts';
import {Button} from '../controls/Button.tsx';
import {Pill} from '../controls/Pill.tsx';
import {daysBetween, formatDate} from '../dates.ts';
import {useProject} from '../project.ts';
import {useChoice} from './choice.ts';
import {OnceKnown} from './OnceKnown.tsx';

const NAMES = 3;

const inDays = (from: string, to: string) => {
    const days = daysBetween(from, to);
    return days === 1 ? 'tomorrow' : `in ${days} days`;
};

export default function Showing(props: { now: EnvironmentsNow }) {
    const {specifications} = useProject();
    const choice = useChoice();
    const single = () => choice.lines() === 1;
    const line = () => specifications().findIndex(({version}) => version.environment === choice.chosen()[0]);
    const showAll = () => {
        choice.clear();
        document.querySelector<HTMLElement>('.chooser')?.focus();
    };
    return (
        <div role="status">
            <Show when={choice.active()}>
                <div class="showing">
                    <Show when={single()} fallback={<Names/>}>
                        <OnceKnown fallback={<Names/>}>
                            <Show when={props.now.environments()[line()]} fallback={<Names/>}>
                                {environment => <One environment={environment()} today={props.now.today()}/>}
                            </Show>
                        </OnceKnown>
                    </Show>
                    <Button class="small" onClick={showAll}>Show all</Button>
                </div>
            </Show>
        </div>
    );
}

function Names() {
    const {specifications} = useProject();
    const choice = useChoice();
    const versions = createMemo(() => choice.chosen().map(name => specifications().find(({version}) => version.environment === name)!.version));
    return (
        <span class="showing-names">
            <For each={versions().slice(0, NAMES)} keyed={({environment}) => environment}>
                {version => <><span class="showing-name" style={colourOf(version().color)} title={version().environment}><Pill kind="release" environment={version().environment}/></span>{' '}</>}
            </For>
            <Show when={versions().length > NAMES}><b>+{versions().length - NAMES}</b></Show>
        </span>
    );
}

function One(props: { environment: EnvironmentNow; today: string }) {
    const next = () => nextOf(props.environment, props.today);
    return (
        <span class="showing-one" style={colourOf(props.environment.color)}>
            <span class="showing-name" title={props.environment.environment}>
                <Pill kind="now" environment={props.environment.environment} version={props.environment.value ?? '–'}/>
            </span>{' '}
            <Show when={next()} fallback={<span class="showing-day text-muted">Nothing soon</span>}>
                {next => <>
                    <span class="sr-only">next</span>{' '}
                    <span class="threaded"><Pill kind="release" version={next().value}/></span>{' '}
                    <span class="showing-day">{formatDate(next().date)}<span class="sr-only">,</span>{' '}<small>{inDays(props.today, next().date)}</small></span>
                </>}
            </Show>
        </span>
    );
}
