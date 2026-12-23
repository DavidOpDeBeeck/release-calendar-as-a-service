import {onSettled, useContext} from 'solid-js';
import type {VersionsOnEachDay} from '../calendar/versions.ts';
import {Button, IconButton} from '../controls/Button.tsx';
import {useProject} from '../project.ts';
import {ThemeContext} from '../theme.ts';

export default function Bar(props: { versions: VersionsOnEachDay; openSettings: () => void }) {
    const {project, toThisMonth} = useProject();
    const theme = useContext(ThemeContext);
    return (
        <header class="flex flex-wrap items-center gap-2 border-b border-line px-5 py-2.5 max-md:px-3">
            <h1 class="mr-auto min-w-0 truncate text-2xl font-bold max-md:order-first max-md:basis-[calc(100%-10rem)]">{project().name}</h1>
            <Months/>
            <Button kind="quiet" onClick={toThisMonth}>Today</Button>
            <div class="flex items-center gap-2 max-md:order-first max-md:gap-0">
                <IconButton icon={props.versions.shown() ? 'eye-slash' : 'eye'} label="Show all versions for each day" kind="quiet"
                            pressed={props.versions.shown()} onClick={() => props.versions.toggle()}/>
                <IconButton icon={theme.dark() ? 'moon' : 'sun'} label="Toggle color mode" kind="quiet" onClick={theme.toggle}/>
                <IconButton icon="gear-six" label="Show settings" kind="quiet" onClick={() => props.openSettings()}/>
            </div>
        </header>
    );
}

function Months() {
    const {month, previousMonth, nextMonth, loadingMonth} = useProject();
    onSettled(() => {
        const press = (event: KeyboardEvent) => {
            if (event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement).closest?.('input') || document.querySelector('dialog[open]')) return;
            if (event.key === 'ArrowLeft') previousMonth();
            if (event.key === 'ArrowRight') nextMonth();
        };
        document.addEventListener('keydown', press);
        return () => document.removeEventListener('keydown', press);
    });
    return (
        <div class="inline-flex items-center max-md:mr-auto" role="group" aria-label="Month">
            <IconButton icon="caret-left" label="Go to previous month" kind="quiet" onClick={previousMonth}/>
            <p class={['min-w-37 text-center text-lg font-bold whitespace-nowrap tabular-nums', {'opacity-60': loadingMonth()}]} aria-live="polite">{month().getMonthName()} {month().year}</p>
            <IconButton icon="caret-right" label="Go to next month" kind="quiet" onClick={nextMonth}/>
        </div>
    );
}
