import {useNavigate} from '@solidjs/router';
import {createSignal} from 'solid-js';
import {createProject} from '../api.ts';
import {Button} from '../controls/Button.tsx';
import {TextField} from '../controls/fields.tsx';
import {useTitle} from '../title.ts';

export function createStart() {
    const navigate = useNavigate();
    const [name, setName] = createSignal('');
    const [error, setError] = createSignal('');
    const [busy, setBusy] = createSignal(false);
    return {
        name, error, busy,
        write: (to: string) => {
            setName(to);
            setError('');
        },
        submit: async (event: SubmitEvent) => {
            event.preventDefault();
            if (busy()) return;
            if (!name().trim()) return void setError('Give the project a name.');
            setBusy(true);
            try {
                navigate(`/${(await createProject({name: name().trim()})).projectId}`);
            } catch (error) {
                setError((error as Error).message);
                setBusy(false);
            }
        }
    };
}

export default function StartPage() {
    const start = createStart();
    useTitle(() => 'Release Calendar');
    return (
        <main class="mx-auto grid min-h-dvh max-w-xl content-center gap-5 p-6">
            <h1 class="text-4xl leading-tight font-bold text-balance md:text-5xl">Know what’s out, and what’s next.</h1>
            <p class="text-lg text-muted">Every environment on one calendar you can share with your team and your clients.</p>
            <form class="mt-2 grid gap-4 md:grid-cols-[1fr_auto] md:items-start" onSubmit={start.submit} novalidate>
                <TextField label="Project name" placeholder="Webshop" value={start.name()} write={start.write} error={start.error()}/>
                <Button class="md:mt-7" kind="primary" type="submit" busy={start.busy()}>Create project</Button>
            </form>
        </main>
    );
}
