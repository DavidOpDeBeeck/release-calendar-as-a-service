import {createSignal, onCleanup} from 'solid-js';

type Values<Name extends string> = Record<Name, string>;
type Problems<Name extends string> = Partial<Record<Name, string>>;

export function createForm<Name extends string>(first: Values<Name>, problemsOf: (values: Values<NoInfer<Name>>) => Problems<NoInfer<Name>>, send: (values: Values<Name>) => Promise<() => void>) {
    const [values, setValues] = createSignal<Values<Name>>(() => first);
    const [checked, setChecked] = createSignal(false);
    const [busy, setBusy] = createSignal(false);
    const [error, setError] = createSignal('');
    let left = false;
    onCleanup(() => {
        left = true;
    });
    return {
        values, busy, error,
        problem: (name: Name): string | undefined => checked() ? problemsOf(values())[name] : undefined,
        write: (name: Name) => (to: string) => void setValues(values => ({...values, [name]: to})),
        submit: async (event: SubmitEvent) => {
            event.preventDefault();
            if (busy()) return;
            const form = event.currentTarget as HTMLFormElement;
            setChecked(true);
            setError('');
            if (Object.values(problemsOf(values())).some(Boolean)) {
                setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
                return;
            }
            setBusy(true);
            try {
                const done = await send(values());
                if (!left) done();
            } catch (error) {
                setError((error as Error).message);
                setBusy(false);
            }
        }
    };
}
