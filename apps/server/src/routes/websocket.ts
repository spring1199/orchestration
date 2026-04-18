// ============================================================
// WebSocket Handler — real-time event streaming
// ============================================================

import type { FastifyInstance } from 'fastify';
import type { Orchestrator } from '../core/orchestrator.js';
import type { StreamEvent, ClientCommand, ServerMessage } from '@conductor/shared';

interface WS {
  readyState: number;
  send(data: string): void;
  on(event: string, listener: (...args: any[]) => void): void;
  close(): void;
}

export function registerWebSocket(app: FastifyInstance, orchestrator: Orchestrator): void {
  // Track connected clients and their subscriptions
  const clients = new Map<WS, Set<string>>(); // ws → Set<taskId>

  // Forward orchestrator stream events to subscribed clients
  orchestrator.on('stream', (event: StreamEvent) => {
    const message: ServerMessage = { type: 'event', event };
    const data = JSON.stringify(message);

    clients.forEach((subscribedTaskIds, ws) => {
      if (subscribedTaskIds.has(event.taskId) || subscribedTaskIds.has('*')) {
        if (ws.readyState === 1) { // WebSocket.OPEN
          ws.send(data);
        }
      }
    });
  });

  app.get('/ws', { websocket: true }, (socket, _request) => {
    const ws = socket as unknown as WS;
    clients.set(ws, new Set(['*'])); // Subscribe to all by default

    console.log(`[WS] Client connected. Total: ${clients.size}`);

    // Send initial state sync
    sendStateSync(ws, orchestrator);

    ws.on('message', async (rawData: any) => {
      try {
        const command: ClientCommand = JSON.parse(rawData.toString());
        await handleCommand(ws, command, orchestrator, clients);
      } catch (error) {
        const errorMsg: ServerMessage = {
          type: 'error',
          message: `Invalid command: ${error}`,
        };
        ws.send(JSON.stringify(errorMsg));
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      console.log(`[WS] Client disconnected. Total: ${clients.size}`);
    });

    ws.on('error', (error: any) => {
      console.error('[WS] Error:', error);
      clients.delete(ws);
    });
  });
}

async function sendStateSync(ws: WS, orchestrator: Orchestrator): Promise<void> {
  const tasks = await orchestrator.getAllTasks();
  const agents = await orchestrator.getAgentRegistry().getAllHealth();

  const message: ServerMessage = {
    type: 'state_sync',
    tasks,
    agents,
  };

  ws.send(JSON.stringify(message));
}

async function handleCommand(
  ws: WS,
  command: ClientCommand,
  orchestrator: Orchestrator,
  clients: Map<WS, Set<string>>
): Promise<void> {
  switch (command.type) {
    case 'subscribe': {
      const subs = clients.get(ws);
      if (subs) subs.add(command.taskId);
      break;
    }

    case 'unsubscribe': {
      const subs = clients.get(ws);
      if (subs) subs.delete(command.taskId);
      break;
    }

    case 'pause':
      await orchestrator.pauseTask(command.taskId);
      break;

    case 'resume':
      await orchestrator.resumeTask(command.taskId);
      break;

    case 'switch_agent':
      await orchestrator.switchAgent(command.taskId, command.agentId as any);
      break;

    case 'rollback':
      await orchestrator.rollbackTask(command.taskId, command.toHandoverId);
      break;

    case 'abort':
      await orchestrator.abortTask(command.taskId);
      break;

    case 'send_message':
      await orchestrator.sendMessage(command.taskId, command.message);
      break;

    default:
      ws.send(JSON.stringify({ type: 'error', message: 'Unknown command' }));
  }
}
