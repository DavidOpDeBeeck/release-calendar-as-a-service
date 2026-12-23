import './calendar.css';
import {createMemo, For} from 'solid-js';
import {colourOf} from '../colours.ts';
import {Pill} from '../controls/Pill.tsx';
import {WEEKDAYS} from '../dates.ts';
import type {DayTO} from '../domain/CalendarTO.ts';
import {useProject} from '../project.ts';

const MOST = 4;

export default function Calendar(props: { versions: boolean }) {
    const {calendar, loadingMonth} = useProject();
    const days = createMemo(() => calendar().weeks.flatMap(({days}) => days));
    return (
        <main class="flex flex-1 flex-col">
            <div class="grid grid-cols-7 py-1.5 text-center text-[15px] font-semibold text-muted">
                <For each={WEEKDAYS}>{name => <span>{name.slice(0, 3)}</span>}</For>
            </div>
            <div class={['grid flex-1 auto-rows-[minmax(84px,1fr)] grid-cols-7 transition-opacity', {'opacity-40 delay-300': loadingMonth()}]} aria-busy={loadingMonth() ? 'true' : undefined}>
                <For each={days()} keyed={day => day.date}>{day => <Day day={day()} versions={props.versions}/>}</For>
            </div>
        </main>
    );
}

function Day(props: { day: DayTO; versions: boolean }) {
    const releases = () => props.day.releases.slice(0, MOST).map(({version}) => version);
    const others = () => props.day.versions.slice(0, MOST).filter(({environment, value}) =>
        !releases().some(release => release.environment === environment && release.value === value));
    return (
        <div class={['group flex min-w-0 flex-col items-center gap-1 border-t border-line px-1 pt-1 pb-2', {'bg-weekend': props.day.weekend}]}
             data-date={props.day.date}>
            <time datetime={props.day.date} aria-current={props.day.today ? 'date' : undefined}
                  class={['grid size-7 place-items-center rounded-full font-semibold tabular-nums', {
                      'bg-sun font-bold text-sun-ink': props.day.today,
                      'text-muted': !props.day.today && (props.day.weekend || props.day.otherMonth),
                  }]}>{Number(props.day.date.slice(-2))}</time>
            <For each={releases()} keyed={false}>
                {version => <span class="calendar-version" style={colourOf(version().color)}><Pill kind="release" environment={version().environment} version={version().value}/></span>}
            </For>
            <For each={others()} keyed={false}>
                {version => (
                    <span class={['calendar-version', {'invisible group-hover:visible': !props.versions}]}
                          style={{...colourOf(version().color), '--under': 'transparent'}}>
                        <Pill kind="now" environment={version().environment} version={version().value}/>
                    </span>
                )}
            </For>
        </div>
    );
}
