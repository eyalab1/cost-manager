# cost-manager

Final project for the Asynchronous Server-Side Development course: **Cost Manager** RESTful web services.

The system is built as **four independent Express microservices**, each running as its own process, all sharing a single MongoDB database. Stack: Express, Mongoose, Pino, MongoDB (Atlas). JavaScript only.

## Services

| Service | Folder | Default port | Endpoints |
|---|---|---|---|
| Logs | `logs-service` | 3004 | `GET /api/logs` |
| Users | `user-service` | 3002 | `POST /api/add`, `GET /api/users`, `GET /api/users/:id` |
| Costs | `cost-service` | 3001 | `POST /api/add`, `GET /api/report` |
| About | `about-service` | 3003 | `GET /api/about` |

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file based on `.env.example` and set `MONGODB_URI` (a shared MongoDB Atlas connection string) along with the per-service variables.

## Run

Each service is a separate process and is started independently:

```bash
npm run start:logs
npm run start:users
npm run start:costs
npm run start:about
```

Development mode with auto-reload uses the matching `dev:*` scripts (`npm run dev:logs`, etc.).

## Tests

```bash
npm test                 # run all services
npm run test:logs        # a single service
npm run test:users
npm run test:costs
npm run test:about
```

Tests run against an in-memory MongoDB instance, so a local MongoDB server is not required.

## Logging

Every service logs each HTTP request to the shared `logs` collection in MongoDB using Pino. The logs service exposes all stored logs at `GET /api/logs`.

## API summary

### Costs (`cost-service`)
- `POST /api/add` — add a cost item (`description`, `category`, `userid`, `sum`).
- `GET /api/report?id=&year=&month=` — monthly report grouped by category. Implements the Computed pattern: reports for past months are cached.

### Users (`user-service`)
- `POST /api/add` — add a user (`id`, `first_name`, `last_name`, `birthday`).
- `GET /api/users` — list all users.
- `GET /api/users/:id` — a user's details with their total costs (`first_name`, `last_name`, `id`, `total`).

### About (`about-service`)
- `GET /api/about` — the development team members (`first_name`, `last_name`).

### Logs (`logs-service`)
- `GET /api/logs` — all stored log entries.

## Error format

Error responses are JSON documents containing at least an `id` and a `message`.
