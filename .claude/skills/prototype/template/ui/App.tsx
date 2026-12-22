// The new UI, still bare: both screens of the app with what the server says, and no design yet. The options build on this.
import {createRouter, useNavigate, useParams} from '@solidjs/router';
import {createMemo, createSignal, Errored, For, Loading, Show} from 'solid-js';
import type {DayTO} from '../../domain/CalendarTO.ts';
import type {VersionTO} from '../../domain/VersionTO.ts';
import {YearMonth} from '../../domain/YearMonth.ts';
import {shown} from '../shown.ts';
import {createProject, findCalendar, findProject} from './api.ts';
import './ui.css';

const BUTTON = 'rounded-md px-3 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Start() {
  const navigate = useNavigate();
  const create = async (event: SubmitEvent) => {
    event.preventDefault();
    const name = new FormData(event.target as HTMLFormElement).get('name') as string;
    navigate(`/${(await createProject({name})).projectId}`);
  };
  return (
    <form onSubmit={create} class="grid min-h-dvh place-content-center gap-3">
      <h1 class="text-2xl font-semibold">Release Calendar</h1>
      <input name="name" required placeholder="Project Name" autocomplete="off" class="rounded-md border border-neutral-300 px-3 py-1.5 dark:border-neutral-700"/>
      <button class={BUTTON}>Create Project</button>
    </form>
  );
}

function Project() {
  const params = useParams();
  const thisMonth = () => YearMonth.parseDate(new Date());
  const [month, setMonth] = createSignal(thisMonth());
  const project = createMemo(() => findProject(params.id!));
  // The month before stays until this one is there
  const calendar = createMemo(() => findCalendar(params.id!, month().toFormattedString()));

  return (
    <Errored fallback={<p class="p-4">This calendar can’t be shown</p>}>
      <Loading fallback={<p class="p-4">Loading…</p>}>
        <div class="flex h-dvh flex-col gap-2 p-4">
          <header class="flex flex-wrap items-center gap-2">
            <h1 class="mr-auto text-xl font-semibold">{project().name}</h1>
            <button type="button" class={BUTTON} aria-label="Go to previous month" onClick={() => setMonth(month => month.previous())}>‹</button>
            <span class="w-36 text-center">{month().getMonthName()} {month().year}</span>
            <button type="button" class={BUTTON} aria-label="Go to next month" onClick={() => setMonth(month => month.next())}>›</button>
            <button type="button" class={BUTTON} onClick={() => setMonth(thisMonth())}>Today</button>
          </header>
          <div class="grid grid-cols-7 text-sm text-neutral-500"><For each={DAYS}>{day => <span class="px-2">{day}</span>}</For></div>
          <div class="grid min-h-0 flex-1 auto-rows-fr grid-cols-7 gap-px bg-neutral-200 p-px dark:bg-neutral-800">
            <For each={calendar().weeks.flatMap(week => week.days)}>{day => <Day day={day}/>}</For>
          </div>
        </div>
      </Loading>
    </Errored>
  );
}

function Day(props: { day: DayTO }) {
  return (
    <div class={['min-w-0 overflow-hidden bg-white p-1 text-sm dark:bg-neutral-950', {'text-neutral-400 dark:text-neutral-600': props.day.otherMonth}]}>
      <span class={['px-1', {'rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900': props.day.today}]}>{Number(props.day.date.slice(-2))}</span>
      <For each={props.day.releases}>{({version}) => <Version version={version}/>}</For>
      {/* The example in options.ts: this is how an option differs */}
      <Show when={shown.option === 'B'}>
        <p class="px-1 text-xs text-neutral-500">{props.day.versions.map(version => version.value).join(' · ')}</p>
      </Show>
    </div>
  );
}

const Version = (props: { version: VersionTO }) => (
  <p class="border-l-4 px-1 leading-tight" style={{'border-color': `var(--color-${props.version.color}-500)`}}>{props.version.environment} {props.version.value}</p>
);

const Router = createRouter({
  routes: [
    {path: '/', component: Start},
    {path: '/:id', component: Project},
  ]
});

export default function App() {
  return <Router>{props => <div class="min-h-dvh bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">{props.children}</div>}</Router>;
}
