# FreshMart Supermarket Management System

Supermarket management platform for FreshMart's three Kigali branches (**Kigali Heights**, **Kimironko**, **Nyabugogo**), supporting:

- **Point of Sale (POS)**
- **Inventory Control**
- **Supplier Ordering**
- **Customer Loyalty**
- **Daily Sales Reporting**

## Project Structure

- `frontend/` — React + Vite web application (Login, Admin Dashboard, Branch Dashboard, Charts, POS, Inventory, Suppliers, Loyalty, Reports)
- `backend/` — Node.js + Express REST API with JWT authentication, role-based access control (`admin`, `manager`, `cashier`), and `pg` PostgreSQL store
- `database/` — PostgreSQL schema and seed script (`init.sql`)

## Seeded Accounts (RBAC & Branch Isolation)

| Role | Branch Scope | Email | Password |
|---|---|---|---|
| `admin` | All Kigali branches + User/Branch management | `admin@freshmart.rw` | `Admin@123` |
| `manager` | FreshMart Kigali Heights (`KGL-HT`) | `kigaliheights@freshmart.rw` | `Branch@123` |
| `manager` | FreshMart Kimironko (`KGL-KM`) | `kimironko@freshmart.rw` | `Branch@123` |
| `manager` | FreshMart Nyabugogo (`KGL-NY`) | `nyabugogo@freshmart.rw` | `Branch@123` |
| `cashier` | FreshMart Kigali Heights (`POS` & `Loyalty`) | `cashier.ht@freshmart.rw` | `Cashier@123` |

## Local Development

### Backend
```bash
cd backend
npm install
npm test
npm start
```

### Frontend
```bash
cd frontend
npm install
npm test
npm run dev
```

## Task 1: Build and Run with Docker

```bash
docker network create freshmart-net

# Build images
docker build -t freshmart-backend:1.0.0 ./backend
docker build -t freshmart-frontend:1.0.0 ./frontend

# Run backend & frontend containers
docker run -d --name backend --network freshmart-net -p 5000:5000 -e STORAGE_MODE=memory freshmart-backend:1.0.0
docker run -d --name frontend --network freshmart-net -p 3000:80 freshmart-frontend:1.0.0
```

## Task 2: Orchestrate with Docker Compose (Frontend + Backend + PostgreSQL)

```bash
docker compose up -d --build
docker compose ps
```

- Web Frontend: http://localhost:3000 (override with `FRONTEND_PORT`)
- REST API: http://localhost:5000/api/health
- PostgreSQL: `localhost:5432` (database `freshmart`)

## Tasks 3, 4, 5 & 7: Jenkins Declarative Pipeline, Automated Tests, SAST & Deploy

The declarative [Jenkinsfile](./Jenkinsfile) runs:
1. **Install & Build** (Stage 2–3): Installs dependencies, builds the Vite frontend, and builds `freshmart-backend` and `freshmart-frontend` Docker images.
2. **Unit Tests** (Stage 4): Runs Jest unit tests (`backend/tests/api.test.js`) and Vitest unit tests (`frontend/tests/format.test.js`) in parallel and publishes JUnit XML results.
3. **PostgreSQL Integration Tests** (Stage 5): Starts `postgres` via Docker Compose and runs `npm run test:integration` against real PostgreSQL.
4. **SAST & Dependency Security Scan** (Stage 6): Runs `eslint-plugin-security` rules (`npm run lint:sast`) and `npm audit --omit=dev --audit-level=high` on both `backend` and `frontend` (plus optional Trivy container scan).
5. **Deploy to System** (Stage 7): Runs `docker compose up -d --wait` and verifies `http://localhost:3000/api/health`.

### Jenkins Credential Setup
Before running the Jenkins pipeline, add a **Secret text** credential in Jenkins (`Manage Jenkins -> Credentials -> System -> Global`) with ID `freshmart-db-password` (for example `freshmart123`).

## Task 6: Automate Releases with GitHub Actions

- [ci.yml](./.github/workflows/ci.yml): Runs backend/frontend unit tests, PostgreSQL integration tests, SAST (`eslint-plugin-security` + `npm audit`), and Vite build on pushes/PRs.
- [release.yml](./.github/workflows/release.yml): Triggered on `v*.*.*` tags or manual `workflow_dispatch`; runs tests/SAST, pushes versioned images to GHCR, packages the Helm chart, and creates a GitHub Release.

## Task 8: Deploy to Minikube (Kubernetes Manifests)

```bash
minikube image load freshmart-backend:1.0.0
minikube image load freshmart-frontend:1.0.0
kubectl apply -f k8s/
kubectl rollout status deployment/backend -n freshmart
kubectl rollout status deployment/frontend -n freshmart
minikube service frontend -n freshmart --url
```

## Task 9: Package and Deploy with Helm

```bash
helm lint ./helm/freshmart
helm package ./helm/freshmart
helm upgrade --install freshmart ./helm/freshmart -n freshmart --create-namespace --wait
helm status freshmart -n freshmart
```



