import { createApp } from './app';

const port = Number(process.env.PORT ?? 3001);
const server = createApp().listen(port, () => {
  console.log(`Hotel comparator API listening on http://localhost:${port}`);
});

function stopServer(): void {
  server.close(() => process.exit(0));
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
