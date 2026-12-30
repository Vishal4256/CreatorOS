# CreatorOS

**CreatorOS** is a production-oriented SaaS platform for AI-assisted YouTube content production, designed to coordinate specialized workflows across video ideation, scripting, packaging, and channel management (with future server-side Gemini and Claude integration).

> **Current Milestone:** Project Foundation (Stage 1–4 setup: Spring Boot backend skeleton with H2 dev profile, React + Vite + Tailwind CSS frontend shell, CI skeleton, and build/test verification). Authentication, database persistence models, and live AI provider integrations are intentionally deferred to upcoming milestones.

---

## Technology Stack

| Layer | Choice |
| :--- | :--- |
| **Backend** | Java 25 LTS, Spring Boot `4.2.1` (Maven Wrapper) |
| **Backend Starters** | Spring Web, Validation, Spring Data JPA, H2 Database, Actuator, Spring Boot Test |
| **Frontend** | React, JavaScript, Vite |
| **Styling & UI** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **Routing & HTTP** | React Router, Axios |
| **Database** | H2 (initial local `dev` profile), PostgreSQL (planned production) |
| **Planned Future Layers** | Spring Security, Gemini & Claude server-side AI gateway, FFmpeg media pipeline |

---

## Repository Structure

```text
CreatorOS/
├── .github/
│   └── workflows/
│       └── ci.yml              # CI checks (backend Maven test, frontend Vite build)
├── backend/                    # Java 25 + Spring Boot 4.2.1 Maven project
│   ├── mvnw / mvnw.cmd         # Maven Wrapper (no global Maven install required)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/creatoros/
│       │   ├── CreatorOsApplication.java
│       │   ├── config/         # CORS & application configuration
│       │   ├── common/         # Shared API error handling & common helpers
│       │   ├── auth/           # Future authentication & workspace RBAC
│       │   ├── channel/        # Future YouTube channel profiles & voice settings
│       │   ├── project/        # Future video production pipeline
│       │   ├── agent/          # Future multi-agent orchestration engine
│       │   ├── ai/             # Future Gemini & Claude server-side gateway
│       │   └── billing/        # Future SaaS plans & usage metering
│       └── main/resources/
│           ├── application.yml
│           └── application-dev.yml
├── frontend/                   # React + JavaScript + Vite + Tailwind CSS v4
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── app/                # Root App component & router configuration
│       ├── components/         # Reusable layout shell & UI components
│       ├── features/           # Feature modules (auth, dashboard, channels, studio, agents)
│       ├── lib/                # Axios API client
│       ├── hooks/              # Custom React hooks
│       ├── assets/             # Static assets
│       └── styles/             # Tailwind CSS entry stylesheet
├── docs/
│   └── ARCHITECTURE.md         # System architecture & future AI strategy
├── .gitignore
└── README.md
```

---

## Prerequisites

* **Git** (2.x+)
* **Java JDK 25** (installed locally; ensure `JAVA_HOME` points to your JDK 25 directory)
* **Node.js 22+ & npm 10+**
* *(No global Maven installation is required — use `backend\mvnw.cmd` on Windows or `./mvnw` on macOS/Linux.)*

---

## Backend Startup Instructions (Windows PowerShell)

```powershell
# Ensure JAVA_HOME points to JDK 25 in your session (if not set globally)
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25.0.2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

cd backend

# Run backend tests
.\mvnw.cmd test

# Start the Spring Boot server (uses the `dev` H2 profile by default)
.\mvnw.cmd spring-boot:run
```

* API & Actuator Health check: `http://localhost:8080/actuator/health`
* H2 Console (dev profile only): `http://localhost:8080/h2-console`

---

## Frontend Startup Instructions

```powershell
cd frontend

# Install dependencies (first time)
npm install

# Start Vite development server (proxies /api and /actuator to localhost:8080)
npm run dev

# Build production bundle
npm run build
```

* Frontend dev server: `http://localhost:5173`

---

## Security & Secrets Policy

* Never commit `.env` files, API keys, tokens, or database credentials to Git.
* All future Gemini, Claude, and YouTube credentials will reside strictly on the backend via environment variables or a secret manager — never in frontend `VITE_*` variables.
