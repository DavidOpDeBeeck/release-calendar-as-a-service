import {useParams} from '@solidjs/router';
import {createSignal, Errored, Loading, Show, type Element} from 'solid-js';
import Bar from './bar/Bar.tsx';
import Calendar from './calendar/Calendar.tsx';
import {createProjectState, ProjectContext, useProject} from './project.ts';
import Settings, {type SettingsView} from './settings/Settings.tsx';
import {Trouble, Waiting} from './states.tsx';
import {useTitle} from './title.ts';

export default function ProjectPage() {
    const params = useParams();
    return <Show when={params.id} keyed>{id => <ProjectWithId id={id}/>}</Show>;
}

function ProjectWithId(props: { id: string }) {
    const project = createProjectState(() => props.id);
    return (
        <ProjectContext value={project}>
            <WithTrouble><Loading fallback={<Waiting/>}><Project/></Loading></WithTrouble>
        </ProjectContext>
    );
}

function WithTrouble(props: { children: Element }) {
    const {reload} = useProject();
    return (
        <Errored fallback={(error, reset) => <Trouble error={error()} again={() => {
            reload();
            reset();
        }}/>}>
            {props.children}
        </Errored>
    );
}

function Project() {
    const {project} = useProject();
    const [settings, setSettings] = createSignal<SettingsView | undefined>(undefined);
    useTitle(() => project().name);
    return (
        <div class="flex min-h-dvh flex-col">
            <Bar openSettings={() => setSettings({name: 'list'})}/>
            <WithTrouble><Calendar/></WithTrouble>
            <Settings view={settings()} show={setSettings}/>
        </div>
    );
}
