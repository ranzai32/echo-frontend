# Echo Frontend

Angular web client for **Echo** — an open-source anonymous microblogging platform (posts, replies, reactions, search, admin moderation).

**Project docs (problem, SDG, DPG, SWOT, team, license, contributing):**  
→ [echo-backend README](https://github.com/MBFG9000/echo-backend#echo)

**Diagrams (draw.io):**  
→ [echo-backend/docs/diagrams](https://github.com/MBFG9000/echo-backend/tree/main/docs/diagrams)

| Part | Repository |
|---|---|
| Backend API | [MBFG9000/echo-backend](https://github.com/MBFG9000/echo-backend) |
| This client | [ranzai32/echo-frontend](https://github.com/ranzai32/echo-frontend) |

## Prerequisites

- Node.js 18+
- Running Echo API (see backend Quick start)

## Development server

```bash
git clone https://github.com/ranzai32/echo-frontend
cd echo-frontend
npm install
npm start
```

Open the URL printed by the CLI (default port in this project: `5173`). Local API URL is set in `src/environments/environment.ts` (`localhost:8080`). Production build uses `environment.prod.ts`.

## Building

```bash
npm run build
```

Artifacts go to `dist/`. For the static nginx container use `deploy/nginx.conf` (SPA `try_files` without `$uri/` redirects).

## Features in this client

- Anonymous session (register / refresh via API)
- Latest and trending post feeds, post detail, and nested replies
- Activity notifications for likes and replies to your posts, with an unread badge and read controls
- Create posts (text + optional attachment), reactions, share link
- Search, profile view, admin login and report queue
- ICQ-style emoticons in `public/emojis/` (tokens like `:biggrin:`)

Admin UI: `/admin/login`. Credentials come from backend `ADMIN_USERNAME` and `ADMIN_PASSWORD`.

## Contributing

Follow the contribution and privacy rules in the backend repo:

- [CONTRIBUTING.md](https://github.com/MBFG9000/echo-backend/blob/main/CONTRIBUTING.md)
- [CODE_OF_CONDUCT.md](https://github.com/MBFG9000/echo-backend/blob/main/CODE_OF_CONDUCT.md)

## Team

| Name | GitHub | Role |
|---|---|---|
| Alikhan Makymov | [ranzai32](https://github.com/ranzai32) | Frontend lead / product |
| Aldiyar Bakhtiyaruly | [aldiyarbakhtiyaruly](https://github.com/aldiyarbakhtiyaruly) | Fullstack |

## License

Same terms as the backend: [MIT License](https://github.com/MBFG9000/echo-backend/blob/main/LICENSE).

## AI usage disclosure

[Claude](https://claude.ai/) was used for documentation wording and coding assistance. Product decisions and final text were reviewed by the team. Full disclosure: [echo-backend README — AI usage](https://github.com/MBFG9000/echo-backend#ai-usage-disclosure).
