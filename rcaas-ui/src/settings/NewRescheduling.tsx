import {Errored, For, Loading, Show, untrack} from 'solid-js';
import {colourOf} from '../colours.ts';
import type {Coming, createEnvironmentsNow} from '../coming.ts';
import {DrawerBody, FormFoot} from '../controls/Drawer.tsx';
import {DateField, Message} from '../controls/fields.tsx';
import {Pill} from '../controls/Pill.tsx';
import type {Stop} from '../controls/Thread.tsx';
import {addDays, daysBetween, formatDate} from '../dates.ts';
import {useProject, type Specification} from '../project.ts';
import {createForm} from './form.ts';
import {Preview} from './Preview.tsx';
import {keyOf} from './unfolded.ts';

const PICKS = 4;

const problemsOf = ({from, to}: Record<'from' | 'to', string>) => ({
    from: from ? undefined : 'Which release moves?',
    to: to ? undefined : 'Pick the new day.',
});
const dayOr = (date: string, otherwise: string) => addDays(date, 0) ? formatDate(date) : otherwise;

const indexOf = (all: Specification[], specification: Specification) => all.findIndex(each => keyOf(each) === keyOf(specification));

type NewReschedulingProps = { specification: Specification; done: () => void };

export default function NewRescheduling(props: NewReschedulingProps & { now: ReturnType<typeof createEnvironmentsNow> }) {
    const {specifications} = useProject();
    return (
        <Errored fallback={<Form specification={props.specification} done={props.done} coming={[]}/>}>
            <Loading fallback={<div class="grid flex-1 place-content-center text-muted"><span class="spin static"/></div>}>
                <Form specification={props.specification} done={props.done} coming={props.now.environments()[indexOf(specifications(), props.specification)]?.coming ?? []}/>
            </Loading>
        </Errored>
    );
}

function Form(props: NewReschedulingProps & { coming: Coming[] }) {
    const {save} = useProject();
    const specification = untrack(() => props.specification);
    const {environment, color} = specification.version;
    const coming = untrack(() => props.coming);
    const form = createForm({from: coming[0]?.date ?? '', to: ''}, problemsOf, async rescheduling => {
        await save(all => {
            const index = indexOf(all, specification);
            if (index < 0) throw new Error(`${environment} isn’t in the settings anymore.`);
            return all.map((each, i) => i === index ? {...each, reschedulings: [...each.reschedulings, rescheduling]} : each);
        });
        return props.done;
    });
    const version = () => coming.find(({date}) => date === form.values().from)?.value ?? '?';
    const becomesOne = () => specification.reschedulings.some(({from, to}) => from <= addDays(form.values().to, 1)! && form.values().from <= addDays(to, 1)!);
    const later = () => daysBetween(form.values().from, form.values().to);
    const stops = (): Stop[] => [
        {kind: 'gone', environment, version: version(), says: dayOr(form.values().from, 'From')},
        {kind: 'release', version: becomesOne() ? '?' : version(), says: dayOr(form.values().to, 'New day')},
    ];
    return (
        <form class="view flex min-h-0 flex-1 flex-col" onSubmit={form.submit} novalidate>
            <DrawerBody>
                <Show when={form.error()}><Message>{form.error()}</Message></Show>
                <Preview color={color} stops={stops()}/>
                <Show when={coming.length}>
                    <div class="field" role="group" aria-label={`Coming up for ${environment}`}>
                        <span class="label" aria-hidden="true">Coming up for {environment}</span>
                        <div class="grid grid-cols-2 gap-2">
                            <For each={coming.slice(0, PICKS)}>
                                {({date, value}) => (
                                    <button type="button" class="btn upcoming justify-start gap-2 pr-3 pl-[7px]" style={colourOf(color)}
                                            aria-pressed={form.values().from === date ? 'true' : 'false'} onClick={() => form.write('from')(date)}>
                                        <Pill kind="release" version={value}/>{' '}{formatDate(date)}
                                    </button>
                                )}
                            </For>
                        </div>
                    </div>
                </Show>
                <div class="grid grid-cols-2 items-start gap-3">
                    <DateField label="From date" value={form.values().from} write={form.write('from')} error={form.problem('from')}/>
                    <DateField label="To date" value={form.values().to} write={form.write('to')} error={form.problem('to')}/>
                </div>
                <Show when={later() > 0}><p class="text-muted">{later()} {later() === 1 ? 'day' : 'days'} later than planned.</p></Show>
            </DrawerBody>
            <FormFoot send="Move release" busy={form.busy()} cancel={() => props.done()}/>
        </form>
    );
}
