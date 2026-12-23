import solid from '@solidjs/vite-plugin';
import tailwind from '@tailwindcss/vite';
import {defineConfig} from 'vite';

export default defineConfig({
    plugins: [solid(), tailwind()],
    server: {
        proxy: {
            '/api': {
                target: 'http://localhost:8080'
            }
        }
    }
});
