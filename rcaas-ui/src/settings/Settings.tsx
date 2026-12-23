import {createEffect, createSignal, For, Match, Show, Switch} from 'solid-js';
import {colourOf} from '../colours.ts';
import {Button, IconButton} from '../controls/Button.tsx';
import {Drawer, DrawerBody, keepFocusInDrawer} from '../controls/Drawer.tsx';
import {Message} from '../controls/fields.tsx';
import {Icon} from '../controls/Icon.tsx';
import {formatDate} from '../dates.ts';
import {useProject, type Specification} from '../project.ts';
import NewRelease from './NewRelease.tsx';
import NewRescheduling from './NewRescheduling.tsx';

export type SettingsView = { name: 'list' } | { name: 'release' } | { name: 'rescheduling'; index: number };
type Show = (view: SettingsView | undefined) => void;
const TITLES = {list: 'Settings', release: 'New release', rescheduling: 'New rescheduling'};

export default function Settings(props: { view: SettingsView | undefined; show: Show }) {
    const toList = () => props.show({name: 'list'});
    const rescheduling = () => props.view?.name === 'rescheduling' ? props.view : undefined;
    return (
        <Drawer open={!!props.view} title={TITLES[props.view?.name ?? 'list']} close={() => props.show(undefined)}>
            <Switch fallback={<List show={props.show}/>}>
                <Match when={props.view?.name === 'release'}><NewRelease done={toList}/></Match>
                <Match when={rescheduling()}>{view => <NewRescheduling index={view().index} done={toList}/>}</Match>
            </Switch>
        </Drawer>
    );
}

function List(props: { show: Show }) {
    const {specifications, save, saving} = useProject();
    const [error, setError] = createSignal('');
    createEffect(specifications, keepFocusInDrawer, {defer: true});
    const change = async (to: (specifications: Specification[]) => Specification[]) => {
        if (saving()) return;
        setError('');
        await save(to).catch(error => setError(error.message));
    };
    const open = (view: SettingsView) => {
        if (!saving()) props.show(view);
    };
    const remove = (index: number) => change(all => all.filter((_, i) => i !== index));
    const removeRescheduling = (index: number, which: number) => change(all => all.map((each, i) =>
        i === index ? {...each, reschedulings: each.reschedulings.filter((_, j) => j !== which)} : each));
    return (
        <DrawerBody busy={saving()}>
            <Show when={error()}><Message>{error()}</Message></Show>
            <For each={specifications()} keyed={false} fallback={<p class="text-muted">No releases yet. Add the first one, and it’s on the calendar.</p>}>
                {(specification, index) => (
                    <Card specification={specification()} reschedule={() => open({name: 'rescheduling', index})}
                          remove={() => void remove(index)} removeRescheduling={which => void removeRescheduling(index, which)}/>
                )}
            </For>
            <Button class="self-start" kind="primary" icon="plus" onClick={() => open({name: 'release'})}>Add a release</Button>
        </DrawerBody>
    );
}

type CardProps = {
    specification: Specification;
    reschedule: () => void;
    remove: () => void;
    removeRescheduling: (index: number) => void;
};

const Card = (props: CardProps) => (
    <article class="grid gap-2.5 rounded-2xl bg-surface p-4" style={colourOf(props.specification.version.color)}>
        <header class="flex items-center gap-2.5">
            <span class="size-4 shrink-0 rounded-full bg-(--v)"/>
            <h3 class="min-w-0 flex-1 truncate text-lg font-bold">{props.specification.version.environment}</h3>
            <IconButton icon="trash" kind="danger" class="small" label={`Remove ${props.specification.version.environment}`} onClick={event => event.detail < 2 && props.remove()}/>
        </header>
        <p class="text-[15px] text-muted">
            Every {props.specification.sprintLength} days since {formatDate(props.specification.startDate)}, from version {props.specification.version.value}
        </p>
        <Show when={props.specification.reschedulings.length}>
            <ul class="text-[15px]">
                <For each={props.specification.reschedulings} keyed={false}>
                    {(rescheduling, index) => (
                        <li class="flex items-center gap-2">
                            <Icon name="arrow-bend-down-right"/>
                            <span class="flex-1">Moved from {formatDate(rescheduling().from)} to <b class="font-bold">{formatDate(rescheduling().to)}</b></span>
                            <IconButton icon="x" kind="quiet" class="small" label="Delete rescheduling" onClick={event => event.detail < 2 && props.removeRescheduling(index)}/>
                        </li>
                    )}
                </For>
            </ul>
        </Show>
        <Button class="small justify-self-start" onClick={() => props.reschedule()}>Move a release</Button>
    </article>
);
