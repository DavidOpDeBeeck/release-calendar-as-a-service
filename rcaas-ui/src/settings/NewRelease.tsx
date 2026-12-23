import {Show, untrack} from 'solid-js';
import {COLOURS} from '../colours.ts';
import {DrawerBody, FormFoot} from '../controls/Drawer.tsx';
import {ColourField, DateField, Message, NumberField, TextField} from '../controls/fields.tsx';
import type {Stop} from '../controls/Thread.tsx';
import {addDays, formatDate} from '../dates.ts';
import {useProject, type Specification} from '../project.ts';
import {createForm} from './form.ts';
import {Preview} from './Preview.tsx';

type Values = Record<'environment' | 'version' | 'startDate' | 'sprintLength' | 'color', string>;
const WHEN = ['First day', 'Next', 'And so on'];

const problemsOf = ({environment, version, startDate, sprintLength}: Values) => ({
    environment: environment.trim() ? undefined : 'Name the environment, such as PRD.',
    version: version ? undefined : 'Which version goes out first?',
    startDate: startDate ? undefined : 'Pick the day of the first release.',
    sprintLength: !sprintLength ? 'How many days until the next one?' : Number(sprintLength) < 1 ? 'Use at least 1 day.' : undefined,
});

const firstReleases = ({environment, version, startDate, sprintLength}: Values) => WHEN.map((when, i): Stop => {
    const date = i === 0 || Number(sprintLength) ? addDays(startDate, i * Number(sprintLength)) : undefined;
    return {
        kind: 'release',
        environment: i === 0 ? environment.trim() || 'PRD' : undefined,
        version: version ? Number(version) + i : '?',
        says: date ? formatDate(date) : when,
    };
});

export default function NewRelease(props: { cancel: () => void; done: (added: Specification) => void }) {
    const {save, specifications} = useProject();
    const unused = untrack(() => COLOURS.find(colour => !specifications().some(({version}) => version.color === colour)));
    const first = {environment: '', version: '', startDate: '', sprintLength: '', color: unused ?? COLOURS[0]};
    const form = createForm(first, problemsOf, async ({environment, version, startDate, sprintLength, color}) => {
        const added = {version: {environment, value: version, color}, startDate, sprintLength: Number(sprintLength), reschedulings: []};
        await save(all => [...all, added]);
        props.done(added);
    });
    return (
        <form class="view flex min-h-0 flex-1 flex-col" onSubmit={form.submit} novalidate>
            <DrawerBody>
                <Show when={form.error()}><Message>{form.error()}</Message></Show>
                <Preview color={form.values().color} stops={firstReleases(form.values())}/>
                <TextField label="Environment" placeholder="PRD" value={form.values().environment} write={form.write('environment')} error={form.problem('environment')}/>
                <ColourField value={form.values().color} write={form.write('color')}/>
                <div class="grid grid-cols-2 items-start gap-3">
                    <NumberField label="Version" placeholder="1" value={form.values().version} write={form.write('version')} error={form.problem('version')}/>
                    <DateField label="Start date" value={form.values().startDate} write={form.write('startDate')} error={form.problem('startDate')}/>
                </div>
                <NumberField label="Sprint length" placeholder="14" unit="days" min={1} value={form.values().sprintLength} write={form.write('sprintLength')} error={form.problem('sprintLength')}/>
            </DrawerBody>
            <FormFoot send="Add release" busy={form.busy()} cancel={() => props.cancel()}/>
        </form>
    );
}
