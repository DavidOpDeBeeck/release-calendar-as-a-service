import {createEffect, createSignal, For, onSettled, Show, useContext} from 'solid-js';
import {COLOURS} from '../colours.ts';
import {nextOf, type EnvironmentsNow} from '../coming.ts';
import {Button, IconButton} from '../controls/Button.tsx';
import {DrawerBody, keepFocusInDrawer} from '../controls/Drawer.tsx';
import {Message} from '../controls/fields.tsx';
import {useLayout} from '../calendar/layout.ts';
import {useProject, type Specification} from '../project.ts';
import {ThemeContext} from '../theme.ts';
import Environment from './Environment.tsx';
import {keyOf, type Unfolded} from './unfolded.ts';

const MOST_CARDS = 5;

type ReleasesProps = {
    now: EnvironmentsNow;
    unfolded: Unfolded;
    latest: string;
    close: () => void;
    place: { top: number };
    add: (color: string) => void;
    reschedule: (specification: Specification) => void;
};

export default function Releases(props: ReleasesProps) {
    const {specifications, save, saving} = useProject();
    const theme = useContext(ThemeContext);
    const layout = useLayout();
    const [error, setError] = createSignal('');
    createEffect(specifications, keepFocusInDrawer, {defer: true});
    let body!: HTMLDivElement;
    onSettled(() => {
        if (!props.latest) body.scrollTop = props.place.top;
    });
    const add = () => {
        if (saving()) return;
        props.place.top = body.scrollTop;
        props.add(unusedColour());
    };
    const short = () => specifications().length > MOST_CARDS;
    const unusedColour = () => COLOURS.find(colour => !specifications().some(({version}) => version.color === colour)) ?? COLOURS[0];
    const changeLayout = () => {
        layout.toggle();
        props.close();
    };
    const next = (index: number) => nextOf(props.now.environments()[index], props.now.today());

    const change = async (to: (specifications: Specification[]) => Specification[]) => {
        if (saving()) return;
        setError('');
        await save(to).catch(error => setError(error.message));
    };
    const remove = (index: number) => change(all => all.filter((_, i) => i !== index));
    const removeRescheduling = (index: number, which: number) => change(all => all.map((each, i) =>
        i === index ? {...each, reschedulings: each.reschedulings.filter((_, j) => j !== which)} : each));

    return (
        <div class="view flex min-h-0 flex-1 flex-col">
            <DrawerBody ref={body} busy={saving()}>
                <Show when={error()}><Message>{error()}</Message></Show>
                <div class={['environments grid grid-cols-1', short() ? 'gap-0.5' : 'gap-3']} data-short={short() ? '' : undefined}>
                    <For each={specifications()} keyed={keyOf} fallback={<p class="text-muted">No releases yet. Add the first one, and it’s on the calendar.</p>}>
                        {(specification, index) => (
                            <Environment specification={specification()}
                                         version={props.now.environments()[index()]?.value}
                                         next={next(index())}
                                         short={short()}
                                         open={!short() || props.unfolded.has(specification())}
                                         latest={props.latest === keyOf(specification())}
                                         toggle={() => props.unfolded.toggle(specification())}
                                         reschedule={() => !saving() && props.reschedule(specification())}
                                         remove={() => void remove(index())}
                                         removeRescheduling={which => void removeRescheduling(index(), which)}/>
                        )}
                    </For>
                </div>
            </DrawerBody>
            <footer class="flex justify-between gap-2.5 border-t max-md:gap-1.5 border-line px-6 pt-3 pb-5 max-md:px-4.5 max-md:pt-2.5 max-md:pb-[max(14px,env(safe-area-inset-bottom))]">
                <Button kind="primary" icon="plus" onClick={add}>Add a release</Button>
                <Show when={specifications().length}>
                    <Button class="ml-auto px-3! md:hidden" icon={layout.inRows() ? 'calendar-blank' : 'rows'} label={layout.inRows() ? 'Show weeks' : 'Show a row for each environment'} onClick={changeLayout}>{layout.inRows() ? 'Weeks' : 'Rows'}</Button>
                </Show>
                <IconButton class="md:hidden" icon={theme.dark() ? 'sun' : 'moon'} label={theme.dark() ? 'Light' : 'Dark'} onClick={theme.toggle}/>
            </footer>
        </div>
    );
}
