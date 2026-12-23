import {createSignal, onSettled} from 'solid-js';

const A_MINUTE = 60_000;
const now = () => new Date().toDateString();

export function createToday() {
    const [today, setToday] = createSignal(now());
    onSettled(() => {
        const look = () => void setToday(now());
        const timer = setInterval(look, A_MINUTE);
        document.addEventListener('visibilitychange', look);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', look);
        };
    });
    return today;
}
