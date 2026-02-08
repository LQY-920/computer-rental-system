# Repository Guidelines

## Project Structure & Module Organization
- `rental-system/backend/`: Express + Sequelize API. `src/app.js` is the entry point; `src/models`, `src/controllers`, `src/routes`, `src/services`, and `src/config` contain core backend layers.
- `rental-system/frontend/`: Vue 3 + Vite admin app. Main code lives in `src/views`, `src/api`, `src/stores`, `src/router`, and `src/layout`.
- `md/` stores PRD/spec docs, `doc/` stores business templates, `img/` stores reference images, and `rental-system/deploy/` holds deployment artifacts.
- Keep feature work aligned across backend API modules and corresponding frontend API/view modules.

## Build, Test, and Development Commands
Use separate terminals for backend and frontend:

```bash
cd rental-system/backend && npm install && npm run dev
cd rental-system/frontend && npm install && npm run dev
```

- `npm run dev` (backend): starts API service (default `http://localhost:3000`).
- `npm start` (backend): starts backend in production-style mode.
- `npm run dev` (frontend): starts Vite dev server.
- `npm run build` (frontend): builds production assets to `rental-system/frontend/dist/`.
- `npm run preview` (frontend): serves the production build locally.

## Coding Style & Naming Conventions
- Use 2-space indentation across JS/Vue files.
- Backend uses CommonJS (`require`); frontend uses ESM and Vue `<script setup>`.
- Naming patterns: models in `PascalCase` (e.g., `RentalOrder.js`), controllers/services in `camelCase` filenames (e.g., `rentalController.js`), page components by feature with `index.vue`.
- Keep API routes under `/api/v1` and response shape consistent: `{ code, message, data }`.

## Testing Guidelines
- No automated test framework is currently configured.
- Backend changes: verify `GET /health`, login flow, and impacted endpoints.
- Frontend changes: run `npm run build` and smoke-test affected pages.
- For complex logic, add reproducible test scripts or introduce tests under a dedicated `tests/` directory.

## Commit & Pull Request Guidelines
- Follow Conventional Commits (seen in history), e.g., `feat: 统一短租订单字段与长租订单一致`.
- Keep commits focused and atomic by feature.
- PRs should include: purpose, impacted modules, DB/ENV changes, verification steps, and UI screenshots when relevant.
- Link related requirement docs (for example `md/PRD-Web后台管理端.md`) or issue IDs.

## Security & Configuration Notes
- Never commit `.env` files or real credentials.
- Do not rely on `sequelize.sync({ alter: true })` for schema changes; provide explicit SQL scripts for manual execution.
