// ============================================================
// WebSocket Hook — connects to Conductor server
// ============================================================

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { StreamEvent, Task, AgentHealth, ClientCommand, ServerMessage } from '@conductor/shared';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';

export interface UseWebSocketReturn {
  connected: boolean;
  tasks: Task[];
  agents: AgentHealth[];
  events: StreamEvent[];
  sendCommand: (command: ClientCommand) => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<AgentHealth[]>([]);
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log('[WS] Connected to Conductor');
    };

    ws.onmessage = (event) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);

        switch (message.type) {
          case 'state_sync':
            setTasks(message.tasks);
            setAgents(message.agents);
            break;

          case 'event':
            setEvents((prev) => [...prev.slice(-500), message.event]); // Keep last 500 events

            // Update task list based on events
            if (message.event.type === 'task_created' || message.event.type === 'task_completed' ||
                message.event.type === 'task_paused' || message.event.type === 'task_failed') {
              // Refetch tasks
              fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/tasks`)
                .then(r => r.json())
                .then(setTasks)
                .catch(console.error);
            }
            break;

          case 'error':
            console.error('[WS] Server error:', message.message);
            break;
        }
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      console.log('[WS] Disconnected. Reconnecting in 3s...');
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (error) => {
      console.error('[WS] Error:', error);
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendCommand = useCallback((command: ClientCommand) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(command));
    }
  }, []);

  return { connected, tasks, agents, events, sendCommand };
}
