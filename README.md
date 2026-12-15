# health-tracker-web

Vue 3 web frontend for the HealthTracker app — a SETU Agile Software Development module project. It consumes the [health-tracker-rest](https://github.com/Ciunas-Bennett/health-tracker-rest) API and is deployed to GitHub Pages as the second deployment of the split architecture.

## Tech stack

| Layer       | Choice                                        |
|-------------|-----------------------------------------------|
| Framework   | Vue 3 (Options API, SFCs)                     |
| Build tool  | Vite                                          |
| Routing     | vue-router 4 (HTML5 history mode)             |
| State       | pinia                                         |
| HTTP client | axios                                         |
| Styling     | Bootstrap 5.3 + FontAwesome (CDN)             |
| CI/CD       | GitHub Actions → GitHub Pages                 |

## Prerequisites

- Node.js 22+ (with npm)

## Local development

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:5173/health-tracker-web/` and calls the
API at `VITE_API_URL` (defaults to `http://localhost:8080` — start the backend
with `mvn clean package && java -jar target/health-tracker-rest-1.0.jar`, or
point at the deployed OpenShift API via a `.env` file; see `.env.example`).

The API allows cross-origin requests from `http://localhost:5173` by default.

## Build

```bash
npm run build    # outputs to dist/
npm run preview  # serve the production build locally
```

`vite.config.js` sets `base: "/health-tracker-web/"` to match the GitHub Pages
project URL.

## Deployment

Every push to `main` builds and deploys to GitHub Pages via
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The production
build bakes in the deployed API URL (`VITE_API_URL`). Because GitHub Pages has
no SPA rewrite, the workflow copies `index.html` to `404.html` so deep links
resolve to the router.

Pull requests are reviewed by [CodeRabbit](https://coderabbit.ai).
