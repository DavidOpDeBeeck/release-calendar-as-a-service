import {NotFound} from './api.ts';
import {Button} from './controls/Button.tsx';

export const Waiting = () => (
    <main class="grid min-h-dvh place-content-center justify-items-center gap-5 p-6 text-muted">
        <span class="spin static"/>
        <p>Getting the calendar…</p>
    </main>
);

export function Trouble(props: { error: unknown; again: () => void }) {
    const error = () => typeof props.error === 'function' ? props.error() : props.error;
    const missing = () => error() instanceof NotFound;
    return (
        <main class="grid min-h-dvh place-content-center justify-items-center gap-3.5 p-6 text-center">
            <h1 class="text-2xl font-bold">{missing() ? 'This calendar isn’t here' : 'The calendar didn’t load'}</h1>
            <p>{missing() ? 'Check the link, or make a new calendar.' : error().message}</p>
            <Button kind="primary" onClick={() => props.again()}>Try again</Button>
        </main>
    );
}
