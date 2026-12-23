import {useParams} from '@solidjs/router';
import {createSignal, Errored, Loading, Show} from 'solid-js';
import Bar from './bar/Bar.tsx';
import Calendar from './calendar/Calendar.tsx';
import {createEnvironmentsNow} from './coming.ts';
import {ChoiceContext, createChoice} from './environments/choice.ts';
import Chooser from './environments/Chooser.tsx';
import Showing from './environments/Showing.tsx';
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
    const now = createEnvironmentsNow();
    useTitle(() => project().name);
    return (
        <ChoiceContext value={createChoice()}>
            <div class="flex min-h-dvh flex-col">
                <Bar openSettings={() => setSettings({name: 'list'})}><Chooser now={now}/></Bar>
                <Calendar/>
                <Showing now={now}/>
                <Settings view={settings()} show={setSettings}/>
            </div>
        </ChoiceContext>
    );
}
