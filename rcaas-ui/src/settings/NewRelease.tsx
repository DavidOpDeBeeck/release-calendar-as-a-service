import {Show} from 'solid-js';
import {COLOURS} from '../colours.ts';
import {DrawerBody, FormFoot} from '../controls/Drawer.tsx';
import {ColourField, DateField, Message, NumberField, TextField} from '../controls/fields.tsx';
import {useProject} from '../project.ts';
import {createForm} from './form.ts';

const FIRST = {environment: '', version: '', startDate: '', sprintLength: '', color: COLOURS[0]};
const MISSING = {
    environment: 'Name the environment, such as PRD.',
    version: 'Which version goes out first?',
    startDate: 'Pick the day of the first release.',
    sprintLength: 'How many days until the next one?',
    color: 'Pick a color.',
};

export default function NewRelease(props: { done: () => void }) {
    const {save} = useProject();
    const form = createForm(FIRST, MISSING, async ({environment, version, startDate, sprintLength, color}) => {
        await save(all => [...all, {
            version: {environment, value: version, color},
            startDate,
            sprintLength: Number(sprintLength),
            reschedulings: [],
        }]);
        props.done();
    });
    return (
        <form class="view flex min-h-0 flex-1 flex-col" onSubmit={form.submit} novalidate>
            <DrawerBody>
                <Show when={form.error()}><Message>{form.error()}</Message></Show>
                <TextField label="Environment" placeholder="PRD" value={form.values().environment} write={form.write('environment')} error={form.missing('environment')}/>
                <ColourField value={form.values().color} write={form.write('color')}/>
                <NumberField label="Version" placeholder="1" value={form.values().version} write={form.write('version')} error={form.missing('version')}/>
                <DateField label="Start date" value={form.values().startDate} write={form.write('startDate')} error={form.missing('startDate')}/>
                <NumberField label="Sprint length" placeholder="14" unit="days" value={form.values().sprintLength} write={form.write('sprintLength')} error={form.missing('sprintLength')}/>
            </DrawerBody>
            <FormFoot send="Add release" busy={form.busy()} cancel={() => props.done()}/>
        </form>
    );
}
