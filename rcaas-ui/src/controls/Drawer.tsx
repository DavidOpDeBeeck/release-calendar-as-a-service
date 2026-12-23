import {createEffect, type Element} from 'solid-js';
import {Button, IconButton} from './Button.tsx';

export function Drawer(props: { open: boolean; title: string; close: () => void; closed?: () => void; children: Element }) {
    let dialog!: HTMLDialogElement;
    let content!: HTMLDivElement;
    let pressed: EventTarget | null = null;
    createEffect(() => props.open, open => {
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    });
    createEffect(() => props.title, (_, before) => {
        if (before && dialog.open) (content.querySelector<HTMLElement>('form input') ?? content).focus();
    });
    return (
        <dialog ref={dialog} class="drawer" aria-label={props.title} onClose={() => {
                    props.close();
                    props.closed?.();
                }}
                onPointerDown={event => pressed = event.target}
                onClick={event => event.target === dialog && pressed === dialog && props.close()}>
            <div ref={content} class="flex h-full flex-col outline-0" tabindex="-1" autofocus>
                <header class="flex items-center justify-between gap-3 pt-5 pr-3.5 pb-3.5 pl-6 max-md:pt-4.5 max-md:pr-2.5 max-md:pb-3 max-md:pl-4.5">
                    <h2 class="text-[26px] leading-tight font-bold">{props.title}</h2>
                    <IconButton icon="x" label="Close" kind="quiet" onClick={() => props.close()}/>
                </header>
                {props.children}
            </div>
        </dialog>
    );
}

export const keepFocusInDrawer = () => {
    if (document.activeElement === document.body) document.querySelector<HTMLElement>('dialog[open] [autofocus]')?.focus();
};

export const DrawerBody = (props: { ref?: HTMLDivElement; busy?: boolean; children: Element }) => (
    <div ref={props.ref} aria-busy={props.busy ? 'true' : undefined} class="drawer-body flex min-h-0 flex-1 flex-col gap-5 overflow-auto overscroll-contain px-6 pt-1 pb-6 max-md:px-4.5 max-md:pb-5 transition-opacity aria-busy:opacity-50 aria-busy:delay-300">{props.children}</div>
);

export const FormFoot = (props: { send: string; busy: boolean; cancel: () => void }) => (
    <footer class="flex justify-end gap-2.5 px-6 pt-3.5 pb-5 max-md:px-4.5 max-md:pt-3 max-md:pb-[max(16px,env(safe-area-inset-bottom))]">
        <Button class="max-md:flex-1" onClick={() => props.cancel()}>Cancel</Button>
        <Button class="max-md:flex-1" kind="primary" type="submit" busy={props.busy}>{props.send}</Button>
    </footer>
);
