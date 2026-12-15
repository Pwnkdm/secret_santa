import 'dotenv/config';
import http from 'http';
import next from 'next';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB } from './src/lib/db.js';
import { registerSocketHandlers } from './src/lib/socketHandler.js';
import { rehydrateActiveTimers } from './src/lib/timerManager.js';

const dev = !process.argv.includes('--prod') && process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port, webpack: true });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(async () => {
    await connectDB();

    const upgradeHandler = app.getUpgradeHandler();

    const httpServer = http.createServer((req, res) => {
      handle(req, res);
    });

    // Keep-alive slightly above Cloudflare edge idle defaults for HTTP polling stability
    httpServer.keepAliveTimeout = 65000;
    httpServer.headersTimeout = 66000;

    const io = new SocketIOServer(httpServer, {
      path: '/socket.io',
      destroyUpgrade: false,
      transports: ['polling', 'websocket'],
      pingTimeout: 30000,
      pingInterval: 25000,
      cors: {
        origin: true,
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        credentials: true,
      },
    });

    // Forward non-Socket.IO upgrades (such as Next.js HMR /_next/webpack-hmr in dev)
    httpServer.on('upgrade', (req, socket, head) => {
      if (!req.url?.startsWith('/socket.io')) {
        upgradeHandler(req, socket, head).catch((err) => {
          console.error('[Server] Upgrade error:', err);
          socket.destroy();
        });
      }
    });

    globalThis.__sf26IO = io;
    registerSocketHandlers(io);
    await rehydrateActiveTimers(io);

    httpServer.listen(port, hostname, () => {
      console.log(`[Next.js + Socket.IO] THE SECRET FILES 2026 ready on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('[Server] Startup error:', err);
    process.exit(1);
  });
