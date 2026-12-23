import {onSettled, Show, type Element} from 'solid-js';
import {useProject} from '../project.ts';

export default function Sheets(props: { month: string; children: () => Element }) {
    const {loadingMonth} = useProject();
    let sheets!: HTMLDivElement;
    let leaving!: HTMLDivElement;
    let last: { month: string; sheet: HTMLElement } | undefined;
    let scrolled: { view: HTMLElement; left: number; top: number } | undefined;

    onSettled(() => {
        const keep = ({target}: Event) => {
            const view = target as HTMLElement;
            if (!leaving.contains(view)) scrolled = {view, left: view.scrollLeft, top: view.scrollTop};
        };
        sheets.addEventListener('scroll', keep, {capture: true, passive: true});
        return () => sheets.removeEventListener('scroll', keep, {capture: true});
    });

    const turn = (month: string, sheet: HTMLElement) => {
        const before = last;
        last = {month, sheet};
        if (!before) return;
        sheets.dataset.direction = month > before.month ? 'next' : 'previous';
        leaving.replaceChildren(before.sheet);
        if (scrolled && before.sheet.contains(scrolled.view)) scrolled.view.scrollTo({left: scrolled.left, top: scrolled.top, behavior: 'instant'});
        scrolled = undefined;
        const animations = before.sheet.getAnimations().map(({finished}) => finished);
        void Promise.allSettled(animations).then(() => {
            if (before.sheet.parentElement === leaving) before.sheet.remove();
        });
    };

    return (
        <div class="sheets" ref={sheets} data-direction="next" aria-busy={loadingMonth() ? 'true' : undefined}>
            <div class="leaving" ref={leaving} aria-hidden="true" inert/>
            <Show when={props.month} keyed>
                {month => {
                    let sheet!: HTMLDivElement;
                    onSettled(() => turn(month, sheet));
                    return <div class="sheet" ref={sheet}>{props.children()}</div>;
                }}
            </Show>
        </div>
    );
}
