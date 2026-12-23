import './calendar.css';
import {createMemo} from 'solid-js';
import {useProject} from '../project.ts';
import {daysOf} from './lanes.ts';
import Sheets from './Sheets.tsx';
import Weeks from './Weeks.tsx';

export default function Calendar() {
    const {calendar, specifications} = useProject();
    const days = createMemo(() => daysOf(calendar(), specifications()));
    const month = createMemo(() => days().find(({otherMonth}) => !otherMonth)!.date.slice(0, 7));
    const size = () => specifications().length <= 5 ? 'few' : specifications().length <= 10 ? 'some' : 'many';
    return (
        <main class="calendar" data-size={size()}>
            <Sheets month={month()}>{() => <Weeks days={days()}/>}</Sheets>
        </main>
    );
}
