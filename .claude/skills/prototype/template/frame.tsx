// The frame around the panes: which option, which scene, how fast and how big. Everything it shows is in the address.
import {render} from '@solidjs/web';
import {createEffect, createMemo, createSignal, flush, For, Show} from 'solid-js';
import './frame.css';
import {prototype} from './options.ts';
import type {Pane} from './pane.tsx';
import type {Shown} from './shown.ts';

const {rounds, scenes} = prototype;
const SPEEDS = {'': 1, half: 1 / 2, quarter: 1 / 4, tenth: 1 / 10, still: 1};
const SIZES = {'': null, phone: {width: 390, height: 780}, desktop: {width: 1280, height: 800}};
const SPEED_NAMES = {'': '1×', half: '½×', quarter: '¼×', tenth: '⅒×', still: 'Reduced'};
const SIZE_NAMES = {'': 'Fill', phone: 'Phone', desktop: 'Desktop'};
type Speed = keyof typeof SPEEDS;
type Size = keyof typeof SIZES;
type Shows = { round: number; ids: string[]; scene: string; speed: Speed; size: Size; dark: boolean };
type Choice = { value: string; name: string };

const choicesOf = (names: Record<string, string>): Choice[] => Object.entries(names).map(([value, name]) => ({value, name}));
const nightHere = matchMedia('(prefers-color-scheme: dark)').matches;
const stillHere = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 1024px)');
const phone = matchMedia('(max-width: 639px)');

const optionsOf = (round: number) => rounds[round].options;
const scenesOf = (round: number) => rounds[round].scenes ?? Object.keys(scenes);
const firstOf = (round: number, count: number) => optionsOf(round).slice(0, count).map(option => option.id);

/** `#r2/A2+A1/Three environments/quarter/phone/dark`: only the round and the options have to be there. An empty pane is `-`. */
const read = (): Shows => {
  const [first = '', ids = '', ...rest] = decodeURIComponent(location.hash.slice(1)).split('/');
  const round = Math.min(Math.max(1, Number(first.slice(1)) || rounds.length), rounds.length) - 1;
  const asked = ids.split('+').slice(0, 2).map(id => optionsOf(round).some(option => option.id === id) ? id : '');
  const among = <T extends string>(words: T[], otherwise: T) => words.find(word => word && rest.includes(word)) ?? otherwise;
  return {
    round,
    ids: asked.some(Boolean) ? asked : firstOf(round, 2),
    scene: among(scenesOf(round), scenesOf(round)[0]),
    speed: among(Object.keys(SPEEDS) as Speed[], stillHere && !rest.includes('moving') ? 'still' : ''),
    size: among(Object.keys(SIZES) as Size[], ''),
    dark: among(['light', 'dark'], nightHere ? 'dark' : 'light') === 'dark',
  };
};
const write = ({round, ids, scene, speed, size, dark}: Shows) =>
  '#' + [`r${round + 1}`, ids.map(id => id || '-').join('+'), encodeURIComponent(scene), speed || (stillHere ? 'moving' : ''), size, dark ? 'dark' : 'light'].filter(Boolean).join('/');

const pressed = (is: boolean) => is ? 'true' : 'false';

const Bars = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg>;
const Again = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.3V5h-2.7"/></svg>;
const Sun = () => <svg viewBox="0 0 16 16" aria-hidden="true" class="size-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="2.6" fill="currentColor" stroke="none"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/></svg>;
const Moon = () => <svg viewBox="0 0 16 16" aria-hidden="true" class="size-4"><path style={{fill: 'currentColor', stroke: 'none'}} d="M12.8 9.6A5 5 0 0 1 6.4 3.2a5 5 0 1 0 6.4 6.4z"/></svg>;
const Side = (props: { side: number }) => (
  <span class="grid size-[18px] shrink-0 place-items-center rounded-full bg-(--side) text-[10px] font-bold text-(--on-side)">{props.side ? 'R' : 'L'}</span>
);
const Recommended = () => (
  <span class="flex shrink-0 items-center gap-1.5 rounded-full bg-(--ready-bg) px-2 text-[12.5px] font-medium text-(--ready)"><span class="size-1.5 rounded-full bg-current"/>recommended</span>
);

/** The browser's list, under a button that says what it picks. */
const Pick = (props: { label: string; chosen: string; choices: Choice[]; choose: (value: string) => void }) => (
  <span class="relative flex h-[34px] min-w-0 flex-1 items-center gap-2 rounded-lg bg-(--soft) pr-7 pl-3 text-[13.5px] font-medium hover:bg-(--strong) has-focus-visible:outline-2">
    <Show when={props.label !== 'Round'}><span class="font-normal text-(--muted)">{props.label}</span></Show>
    <span class="truncate">{props.choices.find(choice => choice.value === props.chosen)?.name}</span>
    <svg viewBox="0 0 16 16" class="absolute right-2 size-4 text-(--muted)" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
    <select aria-label={props.label} class="absolute inset-0 w-full cursor-pointer text-base opacity-0" onChange={event => props.choose(event.currentTarget.value)}>
      <For each={props.choices} keyed={choice => choice.value}>
        {choice => <option value={choice().value} selected={choice().value === props.chosen}>{choice().name}</option>}
      </For>
    </select>
  </span>
);

function Frame() {
  const [shows, setShows] = createSignal(read());
  /** On a phone: the pane in sight. */
  const [seen, setSeen] = createSignal(0);
  /** Beside the panes on a wide screen and a rail below it, a rail everywhere, or over the panes. */
  const [panel, setPanel] = createSignal<'beside' | 'folded' | 'over'>('beside');
  const [loaded, setLoaded] = createSignal(0);
  const [onPhone, setOnPhone] = createSignal(phone.matches);
  const [room, setRoom] = createSignal({width: 0, height: 0});
  let aside!: HTMLElement;
  let rail!: HTMLElement;
  let main!: HTMLElement;

  const roundAt = createMemo(() => shows().round);
  const round = () => rounds[roundAt()];
  const two = () => shows().ids.length > 1;
  const onlyOne = () => round().options.length === 1;
  const sceneChoices = createMemo(() => scenesOf(roundAt()).map(name => ({value: name, name})));
  const change = (to: Partial<Shows>) => setShows(shows => ({...shows, ...to}));
  const sideOf = (id: string) => shows().ids.indexOf(id);
  /** With two panes, each side has a colour. */
  const colourOf = (side: number) => two() ? ['on-left', 'on-right'][side] ?? '' : '';
  const noteOf = (id: string) => round().options.find(option => option.id === id)?.note;

  let turn = 0;
  /** All panes start at the same moment. */
  const replay = async ({ids, scene, speed, dark} = shows()) => {
    const now = ++turn;
    const panes = [...main.querySelectorAll('iframe')].map(view => view.contentWindow as unknown as Partial<Pane>);
    // One that isn't there yet says so when it is
    if (panes.some(pane => !pane?.prepare)) return;
    await Promise.all(panes.map((pane, i) =>
      pane.prepare!({option: ids.filter(Boolean)[i], scene, speed: SPEEDS[speed], still: speed === 'still', dark} satisfies Shown)));
    if (now === turn) panes.forEach(pane => pane.play!());
  };

  addEventListener('pane', () => setLoaded(loaded => loaded + 1));
  addEventListener('hashchange', () => setShows(read()));
  phone.addEventListener('change', () => setOnPhone(phone.matches));
  createEffect(() => ({shows: shows(), loaded: loaded()}), ({shows}) => {
    history.replaceState(null, '', write(shows));
    document.documentElement.classList.toggle('dark', shows.dark);
    document.title = prototype.title;
    void replay(shows);
  });

  const observer = new ResizeObserver(([entry]) => setRoom({width: entry.contentRect.width, height: entry.contentRect.height}));
  /** The size it says it is, drawn smaller when there's no room. */
  const fit = () => {
    const size = onPhone() ? null : SIZES[shows().size];
    if (!size) return {width: '100%', height: '100%', transform: 'translateX(-50%)'};
    const scale = Math.min(1, room().width / size.width, room().height / size.height);
    return {width: `${size.width}px`, height: `${size.height}px`, transform: `scale(${scale}) translateX(-50%)`};
  };

  const toRound = (value: string) => {
    const round = Number(value);
    const scene = shows().scene;
    change({round, ids: firstOf(round, 2), scene: scenesOf(round).includes(scene) ? scene : scenesOf(round)[0]});
    setSeen(0);
  };
  const place = (side: number, id: string) => {
    change({ids: shows().ids.map((each, i) => i === side ? id : each)});
    setSeen(side);
  };
  /** What's shown goes away, and anything else comes where there's room, or else on the right. */
  const tap = (id: string) => {
    const side = sideOf(id);
    if (!two()) change({ids: [id]});
    else if (side >= 0) place(side, '');
    else place(shows().ids[0] ? 1 : 0, id);
  };
  const step = (side: number, by: number) => {
    const {ids} = shows();
    const others = round().options.map(option => option.id).filter(id => id !== ids[1 - side]);
    const at = others.indexOf(ids[side]);
    place(side, others[at < 0 ? (by > 0 ? 0 : others.length - 1) : (at + by + others.length) % others.length]);
  };
  const showOne = () => {
    const {ids} = shows();
    change({ids: [ids[seen()] || ids.find(Boolean) || firstOf(shows().round, 1)[0]]});
    setSeen(0);
  };
  const showTwo = () => {
    if (!two()) change({ids: [shows().ids[0], round().options.find(option => option.id !== shows().ids[0])!.id]});
  };
  const look = (side: number) => {
    setSeen(side);
    void replay();
  };

  const focusIn = (place: HTMLElement) => {
    flush();
    place.querySelector('button')?.focus();
  };
  const showPanel = () => {
    setPanel(wide.matches ? 'beside' : 'over');
    focusIn(aside);
  };
  const hidePanel = () => {
    setPanel(wide.matches ? 'folded' : 'beside');
    focusIn(rail);
  };
  const closeOver = () => {
    if (panel() === 'over') setPanel('beside');
  };
  // With a list open, Escape is the list's
  addEventListener('keydown', ({key, target}) => {
    if (key === 'Escape' && panel() === 'over' && !(target instanceof HTMLOptionElement)) hidePanel();
  });

  return (
    <div class="flex h-dvh flex-col overflow-hidden bg-(--subtle) text-[14px] leading-normal text-(--ink) sm:flex-row">
      <div class="flex h-11 shrink-0 items-center gap-2 border-b border-(--line) px-2 sm:hidden">
        <button type="button" class="icon" aria-label="Options" onClick={showPanel}><Bars/></button>
        <span class="min-w-0 flex-1 truncate font-semibold">{prototype.title}</span>
        <Show when={two()} fallback={<span class="text-[13px] text-(--muted)">{shows().ids[0]}</span>}>
          <span class="switch" role="group" aria-label="Shown">
            <For each={shows().ids} keyed={false}>
              {(id, side) => <button type="button" class={colourOf(side)} aria-pressed={pressed(side === seen())} onClick={() => look(side)}>{id() || '–'}</button>}
            </For>
          </span>
        </Show>
        <button type="button" class="icon" aria-label="Replay" onClick={() => void replay()}><Again/></button>
      </div>

      <nav ref={rail} aria-label="Options" class={['hidden w-14 shrink-0 flex-col items-center gap-1 overflow-auto border-r border-(--line) py-2 sm:flex', {'lg:hidden': panel() !== 'folded'}]}>
        <button type="button" class="icon" aria-label="Show the panel" title="Show the panel" onClick={showPanel}><Bars/></button>
        <span class="py-1 text-[11px] text-(--muted) tabular-nums">R{shows().round + 1}</span>
        <For each={round().options}>
          {({id, note}) => (
            <button type="button" title={note} aria-pressed={pressed(sideOf(id) >= 0)} onClick={() => tap(id)}
                    class={['tinted relative h-8 w-11 shrink-0 text-[12px] font-semibold text-(--muted) hover:bg-(--soft) aria-pressed:bg-(--strong) aria-pressed:text-(--ink)', colourOf(sideOf(id))]}>
              {id}
              <Show when={two() && sideOf(id) >= 0}><span class="absolute -top-1 -right-1"><Side side={sideOf(id)}/></span></Show>
            </button>
          )}
        </For>
        <button type="button" class="icon mt-auto" aria-label="Replay" title="Replay" onClick={() => void replay()}><Again/></button>
        <button type="button" class="icon" aria-label={shows().dark ? 'Light' : 'Dark'} onClick={() => change({dark: !shows().dark})}>
          <Show when={shows().dark} fallback={<Moon/>}><Sun/></Show>
        </button>
      </nav>

      <Show when={panel() === 'over'}><div class="fixed inset-0 z-10 bg-black/35 lg:hidden" onClick={hidePanel}/></Show>
      <aside ref={aside} aria-label="Prototype"
             class={['z-20 flex-col gap-3 border-r border-(--line) bg-(--subtle) pt-3',
               panel() === 'over' ? 'fixed inset-y-0 left-0 flex w-full shadow-2xl sm:w-[300px]' : 'hidden',
               {'lg:static lg:flex lg:w-[296px] lg:shrink-0 lg:shadow-none': panel() !== 'folded'}]}>
        <div class="flex items-center gap-2 pr-3 pl-4">
          <span class="min-w-0 flex-1 truncate text-[12.5px] text-(--muted)" title={prototype.title}>{prototype.title}</span>
          <button type="button" class="icon" aria-label="Hide the panel" onClick={hidePanel}><Bars/></button>
        </div>
        <div class="flex flex-col gap-1.5 px-3">
          <Show when={rounds.length > 1}>
            <span class="flex"><Pick label="Round" chosen={`${shows().round}`} choices={rounds.map(({title}, i) => ({value: `${i}`, name: `R${i + 1} ${title}`}))} choose={toRound}/></span>
          </Show>
          <Show when={!onlyOne()}>
            <span class="flex"><Pick label="Scene" chosen={shows().scene} choices={sceneChoices()} choose={scene => change({scene})}/></span>
          </Show>
          <span class="hidden sm:flex"><Pick label="Size" chosen={shows().size} choices={choicesOf(SIZE_NAMES)} choose={size => change({size: size as Size})}/></span>
          <span class="flex gap-1.5">
            <Pick label="Speed" chosen={shows().speed} choices={choicesOf(SPEED_NAMES)} choose={speed => change({speed: speed as Speed})}/>
            <button type="button" class="flex h-[34px] shrink-0 items-center gap-1.5 bg-(--ink) pr-3 pl-2.5 text-[13.5px] font-medium text-(--on-ink) [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.6]" onClick={() => { void replay(); closeOver(); }}>
              <Again/>Replay
            </button>
          </span>
        </div>
        {/* With nothing to choose from, the scenes are the steps of a flow */}
        <nav class="flex min-h-0 flex-1 flex-col gap-1 overflow-auto border-t border-(--line) p-3" aria-label={onlyOne() ? 'Steps' : 'Options'}>
          <Show when={onlyOne()} fallback={
            <For each={round().options}>
              {({id, note}) => (
                <button type="button" aria-pressed={pressed(sideOf(id) >= 0)} onClick={() => { tap(id); closeOver(); }}
                        class={['tinted group w-full px-3 py-2 text-left text-[13px] leading-5 hover:bg-(--soft) aria-pressed:bg-(--strong)', colourOf(sideOf(id))]}>
                  <span class="flex items-center gap-2">
                    <span class="font-semibold">{id}</span>
                    <Show when={id === round().recommended}><Recommended/></Show>
                    <Show when={two() && sideOf(id) >= 0}><span class="ml-auto"><Side side={sideOf(id)}/></span></Show>
                  </span>
                  <span class="block text-(--muted) group-aria-pressed:text-(--ink)">{note}</span>
                </button>
              )}
            </For>
          }>
            <For each={sceneChoices()}>
              {({name}, at) => (
                <button type="button" aria-pressed={pressed(name === shows().scene)} onClick={() => { change({scene: name}); closeOver(); }}
                        class="flex w-full gap-2 px-3 py-2 text-left text-[13px] leading-5 hover:bg-(--soft) aria-pressed:bg-(--strong)">
                  <span class="text-(--muted) tabular-nums">{at() + 1}.</span>
                  <span class="min-w-0 flex-1"><span class="block font-semibold">{name}</span><span class="block text-(--muted)">{scenes[name].note}</span></span>
                </button>
              )}
            </For>
          </Show>
        </nav>
        <div class="flex shrink-0 items-center gap-2 border-t border-(--line) px-3 py-2.5">
          <Show when={!onlyOne()}>
            <span class="switch" role="group" aria-label="Panes">
              <button type="button" class="px-3!" aria-pressed={pressed(!two())} onClick={showOne}>One</button>
              <button type="button" class="px-3!" aria-pressed={pressed(two())} onClick={showTwo}>Two</button>
            </span>
          </Show>
          <span class="switch ml-auto" role="group" aria-label="Light or dark">
            <button type="button" aria-label="Light" aria-pressed={pressed(!shows().dark)} onClick={() => change({dark: false})}><Sun/></button>
            <button type="button" aria-label="Dark" aria-pressed={pressed(shows().dark)} onClick={() => change({dark: true})}><Moon/></button>
          </span>
        </div>
      </aside>

      <main ref={main} class="relative flex min-h-0 min-w-0 flex-1 bg-(--bg) sm:divide-x sm:divide-(--line)">
        <For each={shows().ids} keyed={false}>
          {(id, side) => (
            // On a phone the other one stays there, out of sight, so it plays along
            <section aria-label={id()} class={['flex min-h-0 min-w-0 flex-1 flex-col max-sm:absolute max-sm:inset-0', colourOf(side), {'max-sm:invisible': side !== seen()}]}>
              <Show when={two()}><span class="h-[3px] shrink-0 bg-(--side)"/></Show>
              <div class="tinted hidden min-h-11 shrink-0 items-center gap-2.5 border-b border-(--line) px-5 py-1.5 text-[13px] sm:flex">
                <span class="font-semibold">{id() || '–'}</span>
                <span class="min-w-0 flex-1 text-(--muted)">{noteOf(id())}</span>
                <Show when={id() === round().recommended && !onlyOne()}><Recommended/></Show>
                <Show when={round().options.length > shows().ids.length}>
                  <span class="flex shrink-0 text-lg leading-none">
                    <button type="button" class="icon" aria-label={`Earlier option${two() ? side ? ' on the right' : ' on the left' : ''}`} onClick={() => step(side, -1)}>‹</button>
                    <button type="button" class="icon" aria-label={`Later option${two() ? side ? ' on the right' : ' on the left' : ''}`} onClick={() => step(side, 1)}>›</button>
                  </span>
                </Show>
              </div>
              <div ref={room => side || observer.observe(room)} class={['relative min-h-0 flex-1 overflow-hidden', {'bg-(--subtle) max-sm:bg-transparent': shows().size !== ''}]}>
                {/* Another option loads its pane afresh, so nothing of the one before stays behind */}
                <Show when={id()} keyed fallback={<p class="grid h-full place-items-center text-[13px] text-(--muted)">Pick an option</p>}>
                  {id => <iframe name="pane" src="/pane" title={`Option ${id}`} class="absolute top-0 left-1/2 max-w-none origin-top-left" style={fit()}/>}
                </Show>
              </div>
            </section>
          )}
        </For>
      </main>
    </div>
  );
}

export const start = () => render(() => <Frame/>, document.getElementById('root')!);
