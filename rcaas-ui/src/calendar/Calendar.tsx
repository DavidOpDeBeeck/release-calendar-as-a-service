import './calendar.css';
import {createMemo, onSettled, Show} from 'solid-js';
import {useChoice} from '../environments/choice.ts';
import {useProject} from '../project.ts';
import {daysOf} from './lanes.ts';
import {LINES_IN_WEEKS, useLayout} from './layout.ts';
import Rows, {type Place} from './Rows.tsx';
import Sheets from './Sheets.tsx';
import Weeks from './Weeks.tsx';

export default function Calendar() {
    const {calendar, specifications} = useProject();
    const choice = useChoice();
    const days = createMemo(() => daysOf(calendar(), specifications()));
    const month = createMemo(() => days().find(({otherMonth}) => !otherMonth)!.date.slice(0, 7));
    const {inRows} = useLayout();
    const size = () => choice.lines() <= LINES_IN_WEEKS ? 'few' : choice.lines() <= 10 ? 'some' : 'many';
    const place: Place = {month: '', day: '', part: 0, top: 0};
    let main!: HTMLElement;
    let focused: string | undefined;

    const holdFocus = ({target}: FocusEvent) => {
        focused = (target as HTMLElement).closest<HTMLElement>('.lane')?.dataset.position;
    };
    const forgetFocus = () => {
        focused = undefined;
    };
    onSettled(() => {
        document.addEventListener('pointerdown', forgetFocus, true);
        return () => document.removeEventListener('pointerdown', forgetFocus, true);
    });
    const releaseFocus = ({relatedTarget}: FocusEvent) => {
        if (relatedTarget) forgetFocus();
    };
    const restoreFocus = () => void requestAnimationFrame(() => {
        if (focused === undefined || document.activeElement !== document.body) return;
        const button = main.querySelector<HTMLElement>(`:is(.sheets > .sheet, .rows) [data-position="${focused}"] .only`);
        button?.focus({preventScroll: true});
        button?.parentElement?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    });

    return (
        <main class="calendar" ref={main} data-layout={inRows() ? 'rows' : 'weeks'} data-size={size()} data-active={choice.active() ? '' : undefined}
              style={{'--lines': `${choice.lines()}`}} onFocusIn={holdFocus} onFocusOut={releaseFocus}>
            <Show when={inRows() && days()} fallback={<Sheets month={month()} arrived={restoreFocus}>{() => <Weeks days={days()}/>}</Sheets>}>
                {days => <Rows days={days()} place={place} arrived={restoreFocus}/>}
            </Show>
        </main>
    );
}
