import {createUniqueId, For, Show, type Element} from 'solid-js';
import {COLOURS, colourOf, nameOfColour} from '../colours.ts';
import {IconButton} from './Button.tsx';
import {Icon} from './Icon.tsx';

type FieldProps = {
    label: string;
    value: string;
    write: (to: string) => void;
    placeholder?: string;
    error?: string;
};

const Field = (props: { id: string; label: string; error?: string; children: Element }) => (
    <div class="field" data-invalid={props.error ? '' : undefined}>
        <label class="label" for={props.id}>{props.label}</label>
        <div class="control">{props.children}</div>
        <Show when={props.error}><p class="error" id={`${props.id}-error`} role="alert"><Icon name="warning-circle"/>{props.error}</p></Show>
    </div>
);

export function TextField(props: FieldProps & { readonly?: boolean }) {
    const id = createUniqueId();
    return (
        <Field id={id} label={props.label} error={props.error}>
            <input id={id} type="text" autocomplete="off" value={props.value} placeholder={props.placeholder} readonly={props.readonly}
                   aria-invalid={props.error ? 'true' : undefined} aria-describedby={props.error ? `${id}-error` : undefined}
                   onInput={event => props.write(event.currentTarget.value)}/>
        </Field>
    );
}

const MOST_DIGITS = 9;
const MOST = 10 ** MOST_DIGITS - 1;

export function NumberField(props: FieldProps & { unit?: string; min?: number }) {
    const id = createUniqueId();
    const step = (by: number) => props.write(String(Math.min(MOST, Math.max(props.min ?? 0, (Number(props.value) || 0) + by))));
    const press = (event: KeyboardEvent) => {
        const by = {ArrowUp: 1, ArrowDown: -1}[event.key];
        if (!by) return;
        event.preventDefault();
        step(by);
    };
    const type = (input: HTMLInputElement) => {
        const digits = input.value.replace(/\D/g, '').slice(0, MOST_DIGITS);
        input.value = digits;
        props.write(digits);
    };
    return (
        <Field id={id} label={props.label} error={props.error}>
            <input id={id} type="text" inputmode="numeric" autocomplete="off" value={props.value} placeholder={props.placeholder}
                   aria-invalid={props.error ? 'true' : undefined} aria-describedby={props.error ? `${id}-error` : undefined}
                   onKeyDown={press} onInput={event => type(event.currentTarget)}/>
            <Show when={props.unit}><span class="text-muted">{props.unit}</span></Show>
            <span class="-mr-2 inline-flex gap-0.5">
                <IconButton icon="minus" label={`Lower ${props.label}`} kind="quiet" class="step" tabindex={-1} onClick={() => step(-1)}/>
                <IconButton icon="plus" label={`Raise ${props.label}`} kind="quiet" class="step" tabindex={-1} onClick={() => step(1)}/>
            </span>
        </Field>
    );
}

export function DateField(props: FieldProps) {
    const id = createUniqueId();
    return (
        <Field id={id} label={props.label} error={props.error}>
            <input id={id} type="date" value={props.value} data-empty={props.value ? undefined : ''}
                   aria-invalid={props.error ? 'true' : undefined} aria-describedby={props.error ? `${id}-error` : undefined}
                   onInput={event => props.write(event.currentTarget.value)}/>
            <Icon name="calendar-blank"/>
        </Field>
    );
}

export function ColourField(props: { value: string; write: (to: string) => void }) {
    const id = createUniqueId();
    let row!: HTMLDivElement;
    const press = (event: KeyboardEvent) => {
        const by = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
        if (!by) return;
        event.preventDefault();
        const to = (COLOURS.indexOf(props.value) + by + COLOURS.length) % COLOURS.length;
        props.write(COLOURS[to]);
        (row.children[to] as HTMLElement).focus();
    };
    return (
        <div class="field">
            <span class="label" id={id}>Color <span class="font-medium text-muted">{nameOfColour(props.value)}</span></span>
            <div class="grid grid-cols-9 gap-1.5" role="radiogroup" aria-labelledby={id} ref={row} onKeyDown={press}>
                <For each={COLOURS}>{colour => (
                    <button type="button" class="btn dot" role="radio" aria-label={nameOfColour(colour)} title={nameOfColour(colour)}
                            aria-checked={props.value === colour ? 'true' : 'false'} tabindex={props.value === colour ? 0 : -1}
                            style={colourOf(colour)} onClick={() => props.write(colour)}>
                        <Icon name="check"/>
                    </button>
                )}</For>
            </div>
        </div>
    );
}

export const Message = (props: { children: Element }) => (
    <p class="flex items-start gap-2 rounded-xl bg-danger/13 px-3 py-2.5" role="alert">
        <span class="mt-0.5 text-danger"><Icon name="warning-circle"/></span><span>{props.children}</span>
    </p>
);
