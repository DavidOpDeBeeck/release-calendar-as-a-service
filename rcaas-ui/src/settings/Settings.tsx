import './settings.css';
import {createSignal, Match, Switch} from 'solid-js';
import type {EnvironmentsNow} from '../coming.ts';
import {Drawer} from '../controls/Drawer.tsx';
import type {Specification} from '../project.ts';
import {createUnfolded, keyOf} from './unfolded.ts';
import NewRelease from './NewRelease.tsx';
import NewRescheduling from './NewRescheduling.tsx';
import Releases from './Releases.tsx';

export type SettingsView = { name: 'list' } | { name: 'release'; color: string } | { name: 'rescheduling'; specification: Specification };
const focusSettingsButton = () => {
    const focused = document.activeElement;
    if (focused === document.body || focused?.closest('dialog')) document.querySelector<HTMLElement>('.bar-settings')?.focus();
};
const TITLES = {list: 'Settings', release: 'New release', rescheduling: 'Move a release'};

export default function Settings(props: { now: EnvironmentsNow; view: SettingsView | undefined; show: (view: SettingsView | undefined) => void }) {
    const unfolded = createUnfolded();
    const [latest, setLatest] = createSignal('');
    const place = {top: 0};
    const toList = () => props.show({name: 'list'});
    const release = () => props.view?.name === 'release' ? props.view : undefined;
    const rescheduling = () => props.view?.name === 'rescheduling' ? props.view : undefined;
    return (
        <Drawer open={!!props.view} title={TITLES[props.view?.name ?? 'list']} close={() => props.show(undefined)} closed={focusSettingsButton}>
            <Switch fallback={
                <Releases now={props.now} unfolded={unfolded} latest={latest()} place={place} close={() => props.show(undefined)}
                          add={color => {
                              setLatest('');
                              props.show({name: 'release', color});
                          }}
                          reschedule={specification => {
                              setLatest(keyOf(specification));
                              props.show({name: 'rescheduling', specification});
                          }}/>
            }>
                <Match when={release()}>
                    {view => (
                        <NewRelease color={view().color} cancel={toList} done={specification => {
                            setLatest(keyOf(specification));
                            unfolded.unfold(specification);
                            toList();
                        }}/>
                    )}
                </Match>
                <Match when={rescheduling()}>{view => <NewRescheduling now={props.now} specification={view().specification} done={toList}/>}</Match>
            </Switch>
        </Drawer>
    );
}
