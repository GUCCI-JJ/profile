# Profile

个人简介网站：3D 房间一角，角色靠近房间内的物品时打开对应的介绍 modal。

## 结构

- `backend/` — Python 3.12 + uv + FastAPI
- `frontend/` — React + TypeScript + Vite

## 开发

后端（端口 8000）：

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

前端（端口 5173，`/api` 代理到后端）：

```bash
cd frontend
npm install
npm run dev
```
