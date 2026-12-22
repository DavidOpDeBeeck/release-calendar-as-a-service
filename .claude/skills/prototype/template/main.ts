// Takes the place of the app's own main.tsx: the frame, and in each of its panes the new UI or the app as it is today.
// Each loads only its own code, so neither has the other's styles.
const {start} = await (window.name === 'pane' ? import('./prototype/pane.tsx') : import('./prototype/frame.tsx'));
start();

export {};
