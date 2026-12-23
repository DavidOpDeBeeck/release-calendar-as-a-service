import {createContext, createMemo, createSignal, useContext} from 'solid-js';
import {useProject} from '../project.ts';

export const LINES_IN_WEEKS = 5;
type Layout = 'weeks' | 'rows';

const remembered = (key: string) => {
    const layout = localStorage.getItem(key);
    return layout === 'weeks' || layout === 'rows' ? layout : undefined;
};

export function createLayout(lines: () => number) {
    const key = `layout ${useProject().id()}`;
    const [choice, setChoice] = createSignal<Layout | undefined>(remembered(key));
    const fitting = (): Layout => lines() > LINES_IN_WEEKS ? 'rows' : 'weeks';
    const inRows = createMemo(() => lines() > 0 && (choice() ?? fitting()) === 'rows');
    return {
        inRows,
        toggle: () => {
            const other = inRows() ? 'weeks' : 'rows';
            const next = other === fitting() ? undefined : other;
            if (next) localStorage.setItem(key, next);
            else localStorage.removeItem(key);
            setChoice(next);
        },
    };
}

export const LayoutContext = createContext<ReturnType<typeof createLayout>>();
export const useLayout = () => useContext(LayoutContext);
