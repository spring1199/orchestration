# 🎵 Conductor — Multi-Agent Orchestration System

Claude Code, Codex CLI, Gemini CLI зэрэг AI coding agent-уудыг нэг dashboard-аас удирдаж, 
даалгавар өгч, limit-based handover хийх систем.

## Хурдан эхлэх

```bash
# 1. Директор руу очих
cd /Users/munkhbayar/.gemini/antigravity/scratch/conductor

# 2. Эхлүүлэх
./start.sh
```

**Дараа нь:** http://localhost:3000 нээнэ.

## Яаж ажилладаг вэ?

1. **Dashboard** дээр `Cmd+K` дарж шинэ task үүсгэнэ
2. Conductor автоматаар тохирох agent-ийг сонгож, CLI subprocess-оор ажиллуулна
3. Agent-ийн limit хүрэх үед → **автомат handover** — context-ийг хадгалж дараагийн agent руу шилжүүлнэ
4. Хэрэглэгч хүссэн үедээ agent солих, pause хийх, rollback хийх боломжтой

## Бүтэц

```
conductor/
├── apps/
│   ├── server/         # Backend — Fastify + WebSocket
│   │   └── src/
│   │       ├── agents/     # Claude Code, Codex, Gemini adapters
│   │       ├── core/       # Orchestrator, Task Manager, Context Store
│   │       ├── routes/     # REST API + WebSocket handlers
│   │       └── db/         # In-memory data store
│   └── web/            # Frontend — Next.js + Tailwind + shadcn/ui
│       └── src/
│           ├── app/        # Pages
│           ├── components/ # Dashboard UI components
│           ├── hooks/      # WebSocket hook
│           └── lib/        # API client
├── packages/
│   └── shared/         # Shared TypeScript types
├── start.sh            # One-command startup
└── docker-compose.yml  # Postgres + Redis (optional)
```

## Agent-ууд

| Agent | CLI Command | Limit Detection |
|---|---|---|
| Claude Code | `claude --print --output-format stream-json` | stderr regex |
| Codex CLI | `codex --approval-mode full-auto --quiet` | exit code / stderr |
| Gemini CLI | `gemini -p "prompt"` | stderr regex |

## API Endpoints

| Method | Endpoint | Тайлбар |
|---|---|---|
| `POST` | `/api/tasks` | Шинэ task үүсгэх |
| `GET` | `/api/tasks` | Бүх task-уудыг авах |
| `POST` | `/api/tasks/:id/pause` | Task-ийг зогсоох |
| `POST` | `/api/tasks/:id/switch` | Agent солих |
| `POST` | `/api/tasks/:id/rollback` | Өмнөх checkpoint руу буцах |
| `GET` | `/api/agents` | Agent-уудын статус |
| `GET` | `/api/health` | Server health |

## Keyboard Shortcuts

| Shortcut | Үйлдэл |
|---|---|
| `⌘K` | Шинэ task нээх |
| `⌘.` | Pause |
| `⇧⌘S` | Agent солих |
| `⌘Z` | Rollback |

## WebSocket

```javascript
const ws = new WebSocket('ws://localhost:3001/ws');
ws.send(JSON.stringify({ type: 'subscribe', taskId: 'task-id' }));
```

## Stack

- **Frontend:** Next.js 16 + React 19 + Tailwind CSS 4 + shadcn/ui
- **Backend:** Fastify 5 + TypeScript + WebSocket
- **Process:** child_process.spawn (CLI agents)
- **Storage:** In-memory (Postgres optional)
