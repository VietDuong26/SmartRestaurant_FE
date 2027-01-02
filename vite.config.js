
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
    base: '/',

    server: {
        host: '127.0.0.1',
        port: 5173,
        open: '/templates/auth.html',

        proxy: {
            '/smart-restaurant': {
                target: 'http://localhost:8080',
                changeOrigin: true,
            },
        },
    },

    build: {
        outDir: 'dist',
        emptyOutDir: true,

        rollupOptions: {
            input: {
                auth: resolve(root, 'templates/auth.html'),
                shop: resolve(root, 'templates/shop/index.html'),
                admin: resolve(root, 'templates/admin/index.html'),
                attendance: resolve(root, 'templates/attendance.html'),
                customerOrder: resolve(root, 'templates/customer/order.html'),
            },
        },
    },
});
