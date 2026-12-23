import {createContext, createEffect, createMemo, createSignal, onSettled, useContext} from 'solid-js';
import {useProject} from '../project.ts';

export function createChoice() {
    const {specifications} = useProject();
    const [names, setNames] = createSignal<string[]>([]);
    const all = createMemo(() => [...new Set(specifications().map(({version}) => version.environment))]);
    const possible = () => all().length > 1;
    const chosen = createMemo(() => possible() ? all().filter(name => names().includes(name)) : []);
    const active = () => chosen().length > 0 && chosen().length < all().length;
    const shows = (name: string) => !active() || chosen().includes(name);
    const clear = () => void setNames([]);

    createEffect(all, (all, before = all) => void setNames(names => {
        const left = names.filter(name => all.includes(name));
        if (!left.length || left.length === all.length) return [];
        return [...left, ...all.filter(name => !before.includes(name))];
    }));

    onSettled(() => {
        const press = ({key, repeat}: KeyboardEvent) => {
            if (key !== 'Escape' || repeat || document.querySelector(':popover-open, dialog[open]')) return;
            clear();
        };
        document.addEventListener('keydown', press);
        return () => document.removeEventListener('keydown', press);
    });

    return {
        all,
        possible,
        chosen,
        active,
        shows,
        clear,
        lines: createMemo(() => specifications().filter(({version}) => shows(version.environment)).length),
        summary: () => !active() ? `All ${all().length}` : chosen().length === 1 ? chosen()[0] : `${chosen().length} of ${all().length}`,
        toggle: (name: string) => void setNames(names => names.includes(name) ? names.filter(each => each !== name) : [...names, name]),
        press: (name: string) => {
            if (chosen().length === 1) clear();
            else setNames([name]);
        },
    };
}

export const ChoiceContext = createContext<ReturnType<typeof createChoice>>();
export const useChoice = () => useContext(ChoiceContext);
