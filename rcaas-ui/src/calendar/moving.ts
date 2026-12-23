const STARTS_AT = 5;
const RECENT = 90;
const FASTEST = 3;

export const movesLittle = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function glide(from: number, to: number, lasts: number, move: (to: number) => void, end: () => void) {
    let began: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
        began ??= now;
        const part = Math.min(1, (now - began) / lasts);
        move(from + (to - from) * (1 - (1 - part) ** 3));
        if (part < 1) frame = requestAnimationFrame(step);
        else end();
    });
    return () => cancelAnimationFrame(frame);
}

export function draggable(view: HTMLElement, moveBy: (pixels: number) => void, letGo: (speed: number) => void) {
    let stop: (() => void) | undefined;
    let dragged = false;

    const press = (down: PointerEvent) => {
        if (down.pointerType !== 'mouse' || down.button !== 0) return;
        let recent = [{x: down.clientX, at: down.timeStamp}];
        const move = ({clientX, timeStamp}: PointerEvent) => {
            if (!dragged && Math.abs(clientX - down.clientX) < STARTS_AT) return;
            dragged = true;
            view.dataset.dragging = '';
            moveBy(recent[recent.length - 1].x - clientX);
            recent = [...recent.filter(({at}) => timeStamp - at < RECENT), {x: clientX, at: timeStamp}];
        };
        const up = ({timeStamp}: PointerEvent) => {
            stop?.();
            if (!dragged) return;
            setTimeout(() => dragged = false);
            const [first, last] = [recent[0], recent[recent.length - 1]];
            const rested = timeStamp - last.at >= RECENT;
            const speed = (first.x - last.x) / Math.max(1, last.at - first.at);
            letGo(rested ? 0 : Math.max(-FASTEST, Math.min(FASTEST, speed)));
        };
        stop = () => {
            delete view.dataset.dragging;
            removeEventListener('pointermove', move);
            removeEventListener('pointerup', up);
            removeEventListener('pointercancel', up);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
        addEventListener('pointercancel', up);
    };
    const click = (event: MouseEvent) => {
        if (dragged) event.stopPropagation();
    };
    view.addEventListener('pointerdown', press);
    view.addEventListener('click', click, true);
    return () => {
        stop?.();
        view.removeEventListener('pointerdown', press);
        view.removeEventListener('click', click, true);
    };
}

const FOLDS_FOR = 340;

const heightOfRow = (view: HTMLElement) => {
    const row = view.appendChild(document.createElement('i'));
    row.className = 'rows-measure';
    const height = row.getBoundingClientRect().height;
    row.remove();
    return height;
};

const isFolding = (view: HTMLElement) => view.getAnimations({subtree: true}).some(animation => animation instanceof CSSTransition && animation.transitionProperty === 'height');

export function holdRow(view: HTMLElement, row: HTMLElement, rowsAbove: number, rows: number) {
    const top = view.querySelector<HTMLElement>('.rows-corner')!.offsetHeight;
    const height = heightOfRow(view);
    const spare = parseFloat(getComputedStyle(row.parentElement!).paddingBottom);
    const mostScrolled = Math.max(0, top + rows * height + spare - view.clientHeight);
    const from = row.offsetTop - view.scrollTop;
    const place = Math.min(view.clientHeight - height, Math.max(top, from));
    const end = top + rowsAbove * height;
    const to = end - Math.min(mostScrolled, Math.max(0, end - place));
    const move = (place: number) => view.scrollTop = row.offsetTop - place;
    const letGo = () => void view.style.removeProperty('--room');

    if (!view.scrollTop && !mostScrolled) return letGo;
    if (movesLittle()) {
        move(to);
        return letGo;
    }
    view.style.setProperty('--room', `${view.clientHeight}px`);
    let frame = 0;
    const rest = () => {
        move(to);
        if (isFolding(view)) frame = requestAnimationFrame(rest);
        else letGo();
    };
    const stop = glide(from, to, FOLDS_FOR, move, rest);
    return () => {
        stop();
        cancelAnimationFrame(frame);
        letGo();
    };
}
