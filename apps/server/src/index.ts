// ============================================================
// Conductor Server — Entry Point
// Fastify + WebSocket + REST API (in-memory, no Postgres needed)
// ============================================================

import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { Orchestrator } from './core/orchestrator.js';
import { registerRoutes } from './routes/api.js';
import { registerWebSocket } from './routes/websocket.js';
import { registerSkillsRoutes } from './routes/skills.js';

const PORT = parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function main() {
  const app = Fastify({
    logger: {
      level: 'info',
    },
  });

  // Plugins
  await app.register(cors, {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  });
  await app.register(websocket);

  // Initialize orchestrator
  const orchestrator = new Orchestrator();

  // Register routes
  registerRoutes(app, orchestrator);
  registerSkillsRoutes(app);
  registerWebSocket(app, orchestrator);

  // Start server
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`
╔══════════════════════════════════════════════╗
║       🎵 Conductor Server v0.1.0            ║
║                                              ║
║  REST API:   http://localhost:${PORT}/api      ║
║  WebSocket:  ws://localhost:${PORT}/ws          ║
║                                              ║
║  Agents: Claude Code, Codex CLI, Gemini CLI  ║
║  Storage: In-memory (no DB needed)           ║
╚══════════════════════════════════════════════╝
    `);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
