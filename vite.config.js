import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Serve .md files as plain text so the AI context file opens in the browser instead of downloading.
const markdownAsText = () => {
  const middleware = (req, res, next) => {
    if (req.url?.split('?')[0].endsWith('.md')) res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    next();
  };
  return {
    name: 'markdown-as-text',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
};

export default defineConfig({
  plugins: [react(), markdownAsText()],
});
