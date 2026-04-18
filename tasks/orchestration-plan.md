# Conductor — Agent & Skills Orchestration Feature

## Зорилго
- Agent/Skills marketplace карт grid UI (AI Templates шиг)
- Visual orchestration diagram — Task → Master → Workers → Tools flow editor
- Dashboard дээрх nav tabs-аар шилжих

## Алхамууд

### 1. Shared Types
- [x] Skill interface (name, description, category, tags)
- [x] OrchestrationFlow, FlowNode, FlowEdge types

### 2. Backend
- [x] In-memory skills store
- [x] GET/POST /api/skills endpoints
- [x] GET/PUT /api/orchestration endpoints

### 3. Frontend — Agents & Skills Page
- [x] Card grid layout (AI Templates style)
- [x] Category filter + search
- [x] Agent cards + Skill cards
- [x] Enable/disable toggle

### 4. Frontend — Orchestration Diagram
- [x] Visual node-based flow diagram
- [x] Task → Master → Agent Workers → Tools layout
- [x] SVG connections with animations
- [x] Click to configure nodes

### 5. Navigation
- [x] Dashboard nav tabs-ийг ажиллуулах (page routing)
