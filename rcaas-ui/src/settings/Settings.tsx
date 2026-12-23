import './settings.css';
import {createSignal, Match, Switch} from 'solid-js';
import {createEnvironmentsNow} from '../coming.ts';
import {Drawer} from '../controls/Drawer.tsx';
import {createUnfolded, keyOf} from './unfolded.ts';
import NewRelease from './NewRelease.tsx';
import NewRescheduling from './NewRescheduling.tsx';
import Releases from './Releases.tsx';

export type SettingsView = { name: 'list' } | { name: 'release' } | { name: 'rescheduling'; index: number };
const TITLES = {list: 'Settings', release: 'New release', rescheduling: 'Move a release'};

export default function Settings(props: { view: SettingsView | undefined; show: (view: SettingsView | undefined) => void }) {
    const now = createEnvironmentsNow();
    const unfolded = createUnfolded();
    const [latest, setLatest] = createSignal('');
    const toList = () => props.show({name: 'list'});
    const rescheduling = () => props.view?.name === 'rescheduling' ? props.view : undefined;
    return (
        <Drawer open={!!props.view} title={TITLES[props.view?.name ?? 'list']} close={() => props.show(undefined)}>
            <Switch fallback={
                <Releases now={now} unfolded={unfolded} latest={latest()} add={() => props.show({name: 'release'})}
                          reschedule={(specification, index) => {
                              setLatest(keyOf(specification));
                              props.show({name: 'rescheduling', index});
                          }}/>
            }>
                <Match when={props.view?.name === 'release'}>
                    <NewRelease cancel={toList} done={specification => {
                        setLatest(keyOf(specification));
                        unfolded.unfold(specification);
                        toList();
                    }}/>
                </Match>
                <Match when={rescheduling()}>{view => <NewRescheduling now={now} index={view().index} done={toList}/>}</Match>
            </Switch>
        </Drawer>
    );
}
