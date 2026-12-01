# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use React components with React Router for the application views. Route API requests through `src/api/client.ts` using relative `/api` paths, and show loading, empty, success, and error states.
- Logic tier decision: Keep HTTP handling in Express routes and business rules in service functions. Validate inputs and return deliberate 4xx responses for invalid or unknown references. Do not add authentication.
- Data tier decision: Use Mongoose models for users, teams, activities, and workouts. Connect through the shared database configuration. Seed stable demo records idempotently; preserve unrelated records and reconcile seeded users' team memberships.
- Activity tracking approach: Accept `userId`, `teamId`, `type`, and `minutes`. Require valid IDs for existing records, a non-empty type, and finite minutes of at least 1. Set points equal to minutes and set `occurredAt` on the server.
- Team management approach: Require non-empty team names and mascots. Trim submitted strings; treat members as optional, but require each supplied member ID to identify an existing user. Preserve team names and mascots in create and list responses.
- Leaderboard approach: Sum activity points by team, sort by total points descending, break ties by team name ascending, and assign 1-based ranks. Include teams that have recorded activity.
- Workout suggestions approach: Find the user by email or return 404. Use the user's fitness goal as the preferred focus, falling back to their most recent activity type if there is no goal. Recommend matching workouts; if none match, return all workouts. Include a reason that mentions the goal and/or recent activity.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` 
