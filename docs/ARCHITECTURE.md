# CreatorOS Architecture & AI Strategy

## 1. Architectural Style: Modular Monolith

CreatorOS begins as a clean **modular monolith** with a decoupled single-page frontend:

* **Backend (`backend/`)**: Java 25 LTS + Spring Boot `4.2.1` organized **package-by-feature** under `com.creatoros`. This avoids premature microservice overhead while enforcing clear module boundaries so components can evolve independently.
* **Frontend (`frontend/`)**: React + JavaScript + Vite + Tailwind CSS v4 organized by **feature slice** (`features/auth`, `features/dashboard`, `features/channels`, `features/studio`, `features/agents`) backed by a shared Axios client (`src/lib/`).

---

## 2. Backend Module Boundaries (`com.creatoros`)

| Package | Responsibility |
| :--- | :--- |
| `config` | Framework configuration (CORS, Jackson, Virtual Threads, future Security/OpenAPI). |
| `common` | Cross-cutting primitives: RFC 7807 `ProblemDetail` exception handling, shared DTO/entity helpers. |
| `auth` | *(Planned)* User accounts, multi-tenant SaaS workspaces, RBAC, Spring Security JWT/OAuth2. |
| `channel` | *(Planned)* Connected YouTube channel profiles, audience personas, brand tone & style guides. |
| `project` | *(Planned)* Video production lifecycle (`brief -> outline -> script -> packaging -> ready`). |
| `agent` | *(Planned)* Multi-agent workflow coordinator, step state persistence, human-in-the-loop approvals. |
| `ai` | *(Planned)* Provider-agnostic LLM gateway routing requests to Gemini and Claude APIs. |
| `billing` | *(Planned)* SaaS subscriptions, plan quotas, and AI credit/token metering. |

---

## 3. Data Layer Evolution

* **Initial Development (`dev` profile):** Embedded **H2** in-memory database (`jdbc:h2:mem:creatoros`) allows zero-setup local iteration and fast integration testing.
* **Production Roadmap:** Transition to **PostgreSQL** with versioned schema migrations (e.g., Flyway) under `src/main/resources/db/migration/` and optional vector indexing (`pgvector`) for channel style/knowledge retrieval.

---

## 4. Future AI Integration Strategy (Gemini + Claude)

> **Note:** No AI providers or agent loops are connected in this foundation milestone.

When implemented in upcoming milestones, AI capabilities will follow these strict boundaries:

1. **Server-Side Only Gateway (`com.creatoros.ai`):**
   * All calls to **Gemini** and **Claude** originate exclusively from the Spring Boot backend.
   * API credentials are supplied via environment variables / secret management — never hardcoded and never exposed to the browser.
   * A unified `LlmProvider` abstraction will allow routing tasks by capability (e.g., long-context research/multimodal video analysis via Gemini; structured scripting/critique via Claude) with consistent retries, timeouts, and token metering.

2. **Durable Multi-Agent Orchestration (`com.creatoros.agent`):**
   * Workflows execute asynchronously (leveraging Java 25 Virtual Threads) and persist intermediate `AgentRun` and `AgentStep` records in the database.
   * Specialized agents (e.g., Topic Researcher, Hook & Title Strategist, Script Writer, Thumbnail Brief Reviewer) produce typed, schema-validated outputs rather than brittle unstructured blobs.
   * Real-time step progress streams cleanly to the React Studio UI via **Server-Sent Events (SSE)**.

3. **Media Pipeline Roadmap:**
   * **FFmpeg** integration will execute asynchronously as isolated background jobs for clip extraction, audio normalization, and asset processing without blocking web request threads.
