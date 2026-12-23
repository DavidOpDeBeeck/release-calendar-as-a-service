import {defineConfig, devices} from '@playwright/test';

const port = process.env.PORT ?? '4173';

export default defineConfig({
    testDir: 'tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    workers: 4,
    reporter: [['list'], ['html', {open: 'never'}]],
    use: {
        baseURL: `http://localhost:${port}`,
        trace: 'retain-on-failure',
    },
    projects: [
        {name: 'chromium', use: {...devices['Desktop Chrome']}},
        {name: 'webkit', use: {...devices['Desktop Safari']}},
        {name: 'phone', use: {...devices['iPhone 15']}},
    ],
    webServer: {
        command: `npx vite build && npx vite preview --port ${port} --strictPort`,
        port: Number(port),
    },
});
