import {useParams} from '@solidjs/router';
import {createSignal, Errored, Loading} from 'solid-js';
import Bar from './bar/Bar.tsx';
import Calendar from './calendar/Calendar.tsx';
import {createProjectState, ProjectContext, useProject} from './project.ts';
import Settings, {type SettingsView} from './settings/Settings.tsx';
import {Trouble, Waiting} from './states.tsx';
import {useTitle} from './title.ts';

export default function ProjectPage() {
    const params = useParams();
    const project = createProjectState(() => params.id!);
    return (
        <ProjectContext value={project}>
            <Errored fallback={(error, reset) => <Trouble error={error} again={() => {
                project.reload();
                reset();
            }}/>}>
                <Loading fallback={<Waiting/>}><Project/></Loading>
            </Errored>
        </ProjectContext>
    );
}

function Project() {
    const {project} = useProject();
    const [settings, setSettings] = createSignal<SettingsView | undefined>(undefined);
    useTitle(() => project().name);
    return (
        <div class="flex min-h-dvh flex-col">
            <Bar openSettings={() => setSettings({name: 'list'})}/>
            <Calendar/>
            <Settings view={settings()} show={setSettings}/>
        </div>
    );
}
