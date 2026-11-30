# Cinephile AI

## Overview

An AI-powered movie recommendation web app where users type natural language queries (e.g. "Something tense like Parasite but with a happier ending") and receive 5–10 personalized movie recommendations with individualized AI-generated explanations for why each film matches their query.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (provisioned but not used — movie data is in-memory)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2 for personalized explanations)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Architecture

- `artifacts/cinephile-ai/` — React + Vite frontend, cinematic dark theme
- `artifacts/api-server/` — Express API server
- `artifacts/api-server/src/lib/movieDatabase.ts` — In-memory movie database (50 curated films)
- `artifacts/api-server/src/lib/movieRecommender.ts` — Keyword scoring + LLM explanation generation
- `artifacts/api-server/src/routes/movies.ts` — Movie recommendation API routes
- `lib/api-spec/openapi.yaml` — OpenAPI contract
- `lib/integrations-openai-ai-server/` — OpenAI client for the server

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/cinephile-ai run dev` — run frontend locally

## API Endpoints

- `POST /api/movies/recommend` — submit natural language query, get back AI recommendations
- `GET /api/movies/suggestions` — example query suggestions for the UI
- `GET /api/movies/genres` — all available genres
- `GET /api/watchlist` — get all watchlist items
- `POST /api/watchlist` — add a movie to the watchlist
- `PATCH /api/watchlist/:id` — update notes on a watchlist item
- `DELETE /api/watchlist/:id` — remove a movie from the watchlist

## How Recommendations Work

1. User types natural language query
2. Backend scores all 50 movies using keyword matching against the query
3. Top matches are selected
4. OpenAI gpt-5.2 generates personalized explanations for why each film matches the specific query
5. Results returned to the frontend with explanation, rating, genres, director, runtime, and a match score
