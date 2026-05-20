# Biometric-Gated Micro-Investment Portfolio Viewer

A secure, high-performance, real-time micro-investment portfolio tracking application built with a modern full-stack TypeScript architecture. The project features a **React Native (Expo)** web/mobile frontend containerized alongside a type-safe **tRPC Express API**, **Prisma ORM**, and **PostgreSQL** database.

---

## 🚀 Quick Start (Docker Compose)

The entire full-stack application is containerized and orchestrated via Docker Compose. Rebuilding the dependencies, seeding the database, and spinning up the servers takes just one command:

```bash
docker-compose up --build
```

### Accessing the Application

*   **Interactive Frontend Dashboard**: Open [http://localhost:8081](http://localhost:8081) in your browser.
*   **tRPC API Boundary**: Accessible at [http://localhost:4000/trpc](http://localhost:4000/trpc).
*   **Database**: PostgreSQL is bound to port `5432` on localhost.

### Seed Credentials

Upon startup, the database is automatically seeded using the details in `submission.json`:

*   **Email**: `test@portfolio.com`
*   **Password**: `SecurePassword123!`

---

## 🛠️ Architecture & Tech Stack

This project represents a premium, secure, and type-safe financial technology application.

```mermaid
graph TD
    subgraph Client [Frontend - Expo Web / Port 8081]
        A[Biometric Gate / AppState Listener] --> B[Premium Portfolio Dashboard]
        B --> C[Custom SVG Sparklines]
        B --> D[tRPC React Query Client]
    end

    subgraph Server [Backend - Express + tRPC / Port 4000]
        D -->|HTTP Batch Link / JWT| E[tRPC Router Boundary]
        E --> F[Auth Middleware]
        F --> G[Holdings & User Controllers]
    end

    subgraph Storage [Database]
        G -->|Prisma Client| H[(PostgreSQL / Port 5432)]
    end
```

### Technology Highlights

1.  **Frontend (Expo & React Native Web)**: Utilizes Expo SDK 51, TypeScript, and standard components to deliver a unified, premium dark HSL-themed responsive interface.
2.  **Type-Safe tRPC API**: Core procedures are entirely type-safe from client to server. Includes public endpoints (`user.register`, `user.login`) and protected assets procedures (`holding.list`, `holding.add`, `holding.remove`).
3.  **State & Data Management**: Utilizes `@tanstack/react-query` under tRPC for intelligent caching, query invalidation, and seamless full-stack state synchronization.
4.  **Database & Seeding**: Driven by PostgreSQL with **Prisma ORM**. Synchronizes schemas and seeds test users securely with salted cryptographic password hashes on startup.

---

## 🔒 Security Features (In-Depth in `SECURITY.md`)

For a comprehensive security architecture overview, see the word-count compliant [SECURITY.md](file:///c:/Users/hp/Documents/portfolio-viewer/SECURITY.md) at the root.

*   **Biometric Gate**: Built using `expo-local-authentication`. The primary portfolio dashboard is completely unmounted during locked states, ensuring zero data-leaks to the React rendering tree until biometrics succeed.
*   **Background Re-Auth Gate**: Keeps track of active and background application cycles. If the app is left in the background for **more than 5 minutes (300 seconds)**, returning to the foreground instantly locks the dashboard, prompts for biometric re-entry, and logs `RE_AUTH_TRIGGERED`.
*   **Secure Device Storage**: Tokens (JWTs) are stored on-device using hardware-backed cryptographic sandboxes via `expo-secure-store`.
*   **Cryptographic Password Hashing**: Passwords are saved as highly secure bcrypt hashes (10 salt rounds), defending against raw-text database leaks.
*   **API Isolation**: The backend uses JWT verification to derive user context. Direct operations on assets are tightly scoped to the decoded token, preventing Insecure Direct Object Reference (IDOR) attacks.

---

## 📈 Financial UI Components & Automation Testing

The dashboard contains premium visual elements engineered to make E2E validation swift and reliable:

*   **Custom SVG Sparklines**: Custom vectors drawn purely using `react-native-svg` (no heavy third-party graphing libraries). Sparklines dynamically color-code (emerald green for gain, crimson red for loss) and reside under `data-testid="sparkline-container-<TICKER>"`.
*   **Fluctuating Price Engine**: Simulates active stock movements with micro-animations.
*   **Stale Price Alerts**: Displays a warning indicator if asset data timestamps exceed 1 hour.
*   **Automation Testing Panels**: A dedicated debug control bar is available at the top. Clicking **"Mock Stale Prices"** backdates all price timestamps by 2 hours, instantly revealing all `data-testid="stale-indicator-<TICKER>"` elements for E2E testing tools.

---

## 📂 Project Structure

```bash
portfolio-viewer/
├── README.md                      # Quickstart guide and overview
├── SECURITY.md                    # Extensive threat modeling & security design
├── docker-compose.yml             # Single-command environment orchestration
├── submission.json                # Standard JSON test user details
├── backend/                       # Node.js + Express + tRPC + Prisma Service
│   ├── Dockerfile                 # Alpine image with native OpenSSL support
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   └── schema.prisma          # Database schema models
│   └── src/
│       ├── index.ts               # Express startup & tRPC context configuration
│       ├── context.ts             # Auth context & JWT extraction
│       ├── trpc.ts                # Router foundations & middleware
│       ├── seed.ts                # Database auto-seeder
│       ├── test-api.ts            # E2E integration test suite
│       └── routers/
│           ├── _app.ts            # Merged root API router
│           ├── user.ts            # user.register & user.login endpoints
│           └── holding.ts         # holding.add, holding.list, holding.remove endpoints
└── frontend/                      # Expo & React Native Web Client
    ├── Dockerfile                 # Node.js development server configuration
    ├── App.tsx                    # Lifecycle, auth router & global layout
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── components/
        │   └── BiometricGate.tsx  # Biometric security gate view
        ├── utils/
        │   └── trpc.ts            # tRPC react hooks hook instantiation
        └── screens/
            ├── LoginRegisterScreen.tsx  # Premium auth interface
            └── PortfolioDashboard.tsx   # Asset viewer, Sparklines & testing tools
```

---

## 🧪 Running Integration Tests

To run the automated E2E integration tests against the tRPC procedures:

```bash
docker exec portfolio-backend npx tsx src/test-api.ts
```

This verifies registering new accounts, authenticating users, generating secure JWT sessions, and blocking unauthorized requests.
