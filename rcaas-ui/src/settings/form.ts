import {createSignal} from 'solid-js';

export function createForm<Name extends string>(first: Record<Name, string>, missingSentences: Record<NoInfer<Name>, string>, send: (values: Record<Name, string>) => Promise<void>) {
    const [values, setValues] = createSignal<Record<Name, string>>(() => first);
    const [checked, setChecked] = createSignal(false);
    const [busy, setBusy] = createSignal(false);
    const [error, setError] = createSignal('');
    const empty = (name: Name) => !values()[name].trim();
    return {
        values, busy, error,
        missing: (name: Name) => checked() && empty(name) ? missingSentences[name] : undefined,
        write: (name: Name) => (to: string) => void setValues(values => ({...values, [name]: to})),
        submit: async (event: SubmitEvent) => {
            event.preventDefault();
            if (busy()) return;
            const form = event.currentTarget as HTMLFormElement;
            setChecked(true);
            setError('');
            if ((Object.keys(first) as Name[]).some(empty)) {
                setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
                return;
            }
            setBusy(true);
            await send(values()).catch(error => {
                setError(error.message);
                setBusy(false);
            });
        }
    };
}
