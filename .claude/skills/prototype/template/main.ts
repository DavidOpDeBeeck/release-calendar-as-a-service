const {start} = await (window.name === 'pane' ? import('./prototype/pane.tsx') : import('./prototype/frame.tsx'));
start();

export {};
