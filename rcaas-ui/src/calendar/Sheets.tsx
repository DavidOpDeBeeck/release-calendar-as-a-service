import {onSettled, Show, type Element} from 'solid-js';
import {useProject} from '../project.ts';

export default function Sheets(props: { month: string; arrived: () => void; children: () => Element }) {
    const {loadingMonth} = useProject();
    let sheets!: HTMLDivElement;
    let leaving!: HTMLDivElement;
    let last: { month: string; sheet: HTMLElement } | undefined;

    const turn = (month: string, sheet: HTMLElement) => {
        const before = last;
        last = {month, sheet};
        if (!before) return;
        sheets.dataset.direction = month > before.month ? 'next' : 'previous';
        leaving.replaceChildren(before.sheet);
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
                    onSettled(() => {
                        turn(month, sheet);
                        props.arrived();
                    });
                    return <div class="sheet" ref={sheet}>{props.children()}</div>;
                }}
            </Show>
        </div>
    );
}
