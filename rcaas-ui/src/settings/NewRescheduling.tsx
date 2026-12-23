import {Show} from 'solid-js';
import {DrawerBody, FormFoot} from '../controls/Drawer.tsx';
import {DateField, Message} from '../controls/fields.tsx';
import {useProject} from '../project.ts';
import {createForm} from './form.ts';

export default function NewRescheduling(props: { index: number; done: () => void }) {
    const {save} = useProject();
    const form = createForm({from: '', to: ''}, {from: 'Which release moves?', to: 'Pick the new day.'}, async rescheduling => {
        await save(all => all.map((each, i) => i === props.index ? {...each, reschedulings: [...each.reschedulings, rescheduling]} : each));
        props.done();
    });
    return (
        <form class="view flex min-h-0 flex-1 flex-col" onSubmit={form.submit} novalidate>
            <DrawerBody>
                <Show when={form.error()}><Message>{form.error()}</Message></Show>
                <DateField label="From date" value={form.values().from} write={form.write('from')} error={form.missing('from')}/>
                <DateField label="To date" value={form.values().to} write={form.write('to')} error={form.missing('to')}/>
            </DrawerBody>
            <FormFoot send="Move release" busy={form.busy()} cancel={() => props.done()}/>
        </form>
    );
}
