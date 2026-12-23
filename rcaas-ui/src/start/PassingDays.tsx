import {createMemo, For, Show} from 'solid-js';
import {colourOf} from '../colours.ts';
import {Pill} from '../controls/Pill.tsx';
import {LINES, versionOn, type Line} from './days.ts';

const BEFORE = 16;
const SHOWN = 54;

const dayOfMonth = (daysFromNow: number) => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromNow).getDate();
};

export function PassingDays(props: { today: number }) {
    const days = createMemo(() => Array.from({length: SHOWN}, (_, index) => props.today - BEFORE + index));
    return (
        <div class="passing" aria-hidden="true" style={{'--today': `${props.today}`}}>
            <div class="passing-row passing-days">
                <div class="passing-move">
                    <For each={days()}>
                        {day => (
                            <span class="passing-day" style={{'--day': `${day}`}}
                                  data-today={day === props.today ? '' : undefined}
                                  data-past={day < props.today ? '' : undefined}>{dayOfMonth(day)}</span>
                        )}
                    </For>
                </div>
            </div>
            <For each={LINES}>{line => <Environment line={line} days={days()} today={props.today}/>}</For>
        </div>
    );
}

function Environment(props: { line: Line; days: number[]; today: number }) {
    const releases = createMemo(() => props.days.filter(day => (day - props.line.first) % props.line.every === 0));
    return (
        <div class="passing-row passing-environment" style={colourOf(props.line.color)}>
            <div class="passing-move">
                <For each={releases()}>
                    {day => (
                        <span class="passing-release" style={{'--day': `${day}`}} data-past={day < props.today ? `${props.today - day}` : undefined}>
                            <Pill kind="release" version={versionOn(props.line, day)}/>
                        </span>
                    )}
                </For>
            </div>
            <p class="passing-name">
                <b>{props.line.environment}</b>{' '}
                <Show when={versionOn(props.line, props.today)} keyed>{version => <span class="passing-now fades">{version}</span>}</Show>
            </p>
        </div>
    );
}
