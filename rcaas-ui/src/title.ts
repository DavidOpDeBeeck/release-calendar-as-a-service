import {createEffect} from 'solid-js';

export const useTitle = (title: () => string) => createEffect(title, title => {
    document.title = title;
});
