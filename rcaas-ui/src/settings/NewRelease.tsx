import {Show} from 'solid-js';
import {COLOURS} from '../colours.ts';
import {DrawerBody, FormFoot} from '../controls/Drawer.tsx';
import {ColourField, DateField, Message, NumberField, TextField} from '../controls/fields.tsx';
import {useProject} from '../project.ts';
import {createForm} from './form.ts';

type Values = Record<'environment' | 'version' | 'startDate' | 'sprintLength' | 'color', string>;
const FIRST = {environment: '', version: '', startDate: '', sprintLength: '', color: COLOURS[0]};

const problemsOf = ({environment, version, startDate, sprintLength}: Values) => ({
    environment: environment.trim() ? undefined : 'Name the environment, such as PRD.',
    version: version ? undefined : 'Which version goes out first?',
    startDate: startDate ? undefined : 'Pick the day of the first release.',
    sprintLength: !sprintLength ? 'How many days until the next one?' : Number(sprintLength) < 1 ? 'Use at least 1 day.' : undefined,
});

export default function NewRelease(props: { done: () => void }) {
    const {save} = useProject();
    const form = createForm(FIRST, problemsOf, async ({environment, version, startDate, sprintLength, color}) => {
        await save(all => [...all, {
            version: {environment, value: Number(version), color},
            startDate,
            sprintLength: Number(sprintLength),
            reschedulings: [],
        }]);
        return props.done;
    });
    return (
        <form class="view flex min-h-0 flex-1 flex-col" onSubmit={form.submit} novalidate>
            <DrawerBody>
                <Show when={form.error()}><Message>{form.error()}</Message></Show>
                <TextField label="Environment" placeholder="PRD" value={form.values().environment} write={form.write('environment')} error={form.problem('environment')}/>
                <ColourField value={form.values().color} write={form.write('color')}/>
                <NumberField label="Version" placeholder="1" value={form.values().version} write={form.write('version')} error={form.problem('version')}/>
                <DateField label="Start date" value={form.values().startDate} write={form.write('startDate')} error={form.problem('startDate')}/>
                <NumberField label="Sprint length" placeholder="14" unit="days" min={1} value={form.values().sprintLength} write={form.write('sprintLength')} error={form.problem('sprintLength')}/>
            </DrawerBody>
            <FormFoot send="Add release" busy={form.busy()} cancel={() => props.done()}/>
        </form>
    );
}
