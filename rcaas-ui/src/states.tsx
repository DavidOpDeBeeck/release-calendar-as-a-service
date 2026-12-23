import './states.css';
import {For, Show} from 'solid-js';
import {NotFound} from './api.ts';
import {colourOf} from './colours.ts';
import {Button} from './controls/Button.tsx';

const Mark = () => (
    <span class="mark" aria-hidden="true">
        <For each={['blue', 'orange', 'green']}>
            {(colour, index) => <span class="mark-line" style={{...colourOf(colour), '--n': `${index()}`}}/>}
        </For>
    </span>
);

export const Waiting = () => (
    <main class="waiting grid min-h-dvh place-content-center justify-items-center gap-3.5 p-6 text-center text-muted">
        <Mark/>
        <p>Getting the calendar…</p>
    </main>
);

export const NothingPlanned = (props: { addRelease: () => void }) => (
    <div class="nothing-planned fixed inset-x-0 bottom-(--up) z-4 mx-auto grid max-h-[calc(100dvh-var(--bar-h)-var(--up)-.5rem)] w-[min(420px,calc(100%-2rem))] justify-items-center gap-2 overflow-auto rounded-[20px] bg-raised px-6 pt-7 pb-6 text-center shadow-[0_16px_50px_rgb(9_18_48/.16),0_0_0_1px_var(--line)] [--up:14vh] max-md:[--up:1.25rem]">
        <Mark/>
        <h2 class="mt-2 text-2xl font-bold">Nothing planned yet</h2>
        <p class="text-balance text-muted">Add an environment with its first release, and the calendar fills in the rest.</p>
        <Button class="mt-2.5" kind="primary" icon="plus" onClick={() => props.addRelease()}>Add a release</Button>
    </div>
);

export function Trouble(props: { error: unknown; again: () => void }) {
    const missing = () => props.error instanceof NotFound;
    return (
        <main class="grid min-h-[calc(100dvh-5rem)] place-content-center justify-items-center gap-3.5 p-6 text-center">
            <span class="broken-line mb-2" aria-hidden="true"/>
            <h1 class="text-2xl font-bold">{missing() ? 'This calendar isn’t here' : 'The calendar didn’t load'}</h1>
            <p class="text-muted">{missing() ? 'Check the link, or make a new calendar.' : (props.error as Error).message}</p>
            <div class="flex flex-wrap justify-center gap-2">
                <Button kind="primary" onClick={() => props.again()}>Try again</Button>
                <Show when={missing()}><a class="btn quiet" href="/">Make a new calendar</a></Show>
            </div>
        </main>
    );
}
