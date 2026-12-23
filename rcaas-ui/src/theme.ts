import {createContext, createEffect, createMemo, createSignal, onSettled} from 'solid-js';

const KEY = 'theme';
type Choice = 'light' | 'dark';

const chosen = () => {
    const theme = localStorage.getItem(KEY);
    return theme === 'light' || theme === 'dark' ? theme : undefined;
};

export function createTheme() {
    const device = matchMedia('(prefers-color-scheme: dark)');
    const [choice, setChoice] = createSignal<Choice | undefined>(chosen());
    const [deviceDark, setDeviceDark] = createSignal(device.matches);
    const theme = createMemo((): Choice => choice() ?? (deviceDark() ? 'dark' : 'light'));
    const dark = () => theme() === 'dark';

    const show = (theme: Choice) => {
        document.documentElement.dataset.theme = theme;
    };
    show(chosen() ?? (device.matches ? 'dark' : 'light'));
    createEffect(theme, show);

    onSettled(() => {
        const follow = () => void setDeviceDark(device.matches);
        device.addEventListener('change', follow);
        return () => device.removeEventListener('change', follow);
    });

    return {
        dark,
        toggle: () => {
            const next = dark() ? 'light' : 'dark';
            localStorage.setItem(KEY, next);
            setChoice(next);
        }
    };
}

export const ThemeContext = createContext<ReturnType<typeof createTheme>>();
