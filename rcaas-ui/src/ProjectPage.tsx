import {useParams} from '@solidjs/router';
import {createSignal, Errored, Loading, Show, type Element} from 'solid-js';
import Bar from './bar/Bar.tsx';
import Calendar from './calendar/Calendar.tsx';
import {COLOURS} from './colours.ts';
import {createLayout, LayoutContext} from './calendar/layout.ts';
import {createEnvironmentsNow} from './coming.ts';
import {ChoiceContext, createChoice} from './environments/choice.ts';
import Chooser from './environments/Chooser.tsx';
import Showing from './environments/Showing.tsx';
import {createProjectState, ProjectContext, useProject} from './project.ts';
import Settings, {type SettingsView} from './settings/Settings.tsx';
import {NothingPlanned, Trouble, Waiting} from './states.tsx';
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
    const {project, specifications} = useProject();
    const [settings, setSettings] = createSignal<SettingsView | undefined>(undefined);
    const now = createEnvironmentsNow();
    const choice = createChoice();
    useTitle(() => project().name);
    return (
        <ChoiceContext value={choice}><LayoutContext value={createLayout(() => specifications().length)}>
            <div class="flex min-h-dvh flex-col">
                <Bar openSettings={() => setSettings({name: 'list'})}><Chooser now={now}/></Bar>
                <WithTrouble>
                    <Calendar/>
                    <Show when={!specifications().length}><NothingPlanned addRelease={() => setSettings({name: 'release', color: COLOURS[0]})}/></Show>
                </WithTrouble>
                <Showing now={now}/>
                <Settings now={now} view={settings()} show={setSettings}/>
            </div>
        </LayoutContext></ChoiceContext>
    );
}
