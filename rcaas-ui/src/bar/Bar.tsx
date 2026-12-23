import './bar.css';
import {onSettled, Show, useContext, type Element} from 'solid-js';
import {Button, IconButton} from '../controls/Button.tsx';
import {useLayout} from '../calendar/layout.ts';
import {useProject} from '../project.ts';
import {ThemeContext} from '../theme.ts';

export default function Bar(props: { openSettings: () => void; children: Element }) {
    const {project, isThisMonth, toThisMonth, specifications} = useProject();
    const {inRows, toggle} = useLayout();
    const theme = useContext(ThemeContext);
    let bar!: HTMLElement;
    const backToThisMonth = () => {
        toThisMonth();
        bar.querySelector<HTMLElement>('.bar-months button')?.focus();
    };
    return (
        <header class="bar" ref={bar}>
            <h1 class="bar-project">{project().name}</h1>
            <Button class={['bar-today', {away: !isThisMonth()}]} kind={isThisMonth() ? 'quiet' : 'primary'} onClick={backToThisMonth}>Today</Button>
            <Months/>
            {props.children}
            <Show when={specifications().length}>
                <IconButton icon={inRows() ? 'calendar-blank' : 'rows'} label={inRows() ? 'Show weeks' : 'Show a row for each environment'} kind="quiet" class="max-md:hidden" onClick={toggle}/>
            </Show>
            <IconButton icon={theme.dark() ? 'moon' : 'sun'} label="Toggle color mode" kind="quiet" class="max-md:hidden" onClick={theme.toggle}/>
            <IconButton icon="gear-six" label="Show settings" kind="quiet" class="bar-settings" onClick={() => props.openSettings()}/>
        </header>
    );
}

const scrollsOn = (target: HTMLElement, {key, repeat}: KeyboardEvent) => {
    const view = target.closest?.('.rows');
    if (!view) return false;
    const most = view.scrollWidth - view.clientWidth;
    if (most <= 1) return false;
    return repeat || (key === 'ArrowLeft' ? view.scrollLeft > 1 : view.scrollLeft < most - 1);
};

function Months() {
    const {month, previousMonth, nextMonth, loadingMonth} = useProject();
    onSettled(() => {
        const press = (event: KeyboardEvent) => {
            if (event.metaKey || event.ctrlKey || event.altKey || (event.target as HTMLElement).closest?.('input') || document.querySelector('dialog[open], :popover-open')) return;
            if (scrollsOn(event.target as HTMLElement, event)) return;
            if (event.key === 'ArrowLeft') previousMonth();
            if (event.key === 'ArrowRight') nextMonth();
        };
        document.addEventListener('keydown', press);
        return () => document.removeEventListener('keydown', press);
    });
    return (
        <div class="bar-months" role="group" aria-label="Month" data-loading={loadingMonth() ? '' : undefined}>
            <IconButton icon="caret-left" label="Go to previous month" kind="quiet" onClick={previousMonth}/>
            <p class="bar-month" aria-live="polite">{month().getMonthName()} {month().year}</p>
            <IconButton icon="caret-right" label="Go to next month" kind="quiet" onClick={nextMonth}/>
        </div>
    );
}
