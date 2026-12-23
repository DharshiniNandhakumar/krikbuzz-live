# Krikbuzz Live

A real-time cricket match centre. A simulated match bowls a ball every 2.5 seconds and every fan sees it instantly.

**Live app:** https://krikbuzz-live-f2xk.onrender.com (free server: the first load can take about a minute)

## Features
- Sign up and log in (JWT), with fan and admin roles
- Live score and ball-by-ball feed over WebSocket, with catch-up after reconnecting
- Predict the runs in an upcoming over (0-5, 6-10, 11+) and climb the leaderboard
- Fan chat with rate limit and moderation
- AI commentary and "Ask the match"
- Mobile-first web page

## Run locally
Needs Node.js 20+ and PostgreSQL.

```bash
npm install
export DATABASE_URL=postgres://user:password@localhost:5432/krikbuzz
export JWT_SECRET=any-long-random-text
export GROQ_API_KEY=your-key   # optional
npm start                      # http://localhost:3000
npm test                       # unit tests, no database needed
```

Tables are created on startup.

## API
| Method | Path | Login | Purpose |
|---|---|---|---|
| GET | /api/health | no | Health check |
| POST | /api/auth/signup | no | `{email, password, name}` |
| POST | /api/auth/login | no | `{email, password}` |
| GET | /api/matches | no | Matches and current score |
| GET | /api/matches/:id/balls?since=N | no | Balls after seq N |
| POST | /api/matches/:id/predictions | yes | `{innings, over, bucket}` |
| GET | /api/matches/:id/leaderboard | no | Top 50 |
| GET | /api/matches/:id/chat | no | Last 50 messages |
| POST | /api/matches/:id/chat | yes | `{text}` |
| POST | /api/matches/:id/ask | no | `{question}` |
| POST | /api/matches/:id/simulate | admin | Bowl one ball |

Send the token as `Authorization: Bearer <token>`.

**WebSocket:** `/ws?matchId=demo&since=N` sends `ball`, `chat` and `leaderboard` messages.

## Test logins
| Role | Email | Password |
|---|---|---|
| Admin | admin3@krikbuzz.test | CricTest#4826 |
| Fan | fan3@krikbuzz.test | CricTest#4826 |

## Feature status
| Feature | Status |
|---|---|
| Sign up, log in, admin role | Working |
| Live score across two windows | Working |
| Predictions and leaderboard | Working, lock rules not yet tested |
| Fan chat and moderation | Working, rate limit not yet tested |
| Ask the match | Working for top scorer, other questions not yet tested |
| Reconnect catch-up | Not yet tested |
| AI commentary | Showing on balls, some wording errors |

## AI usage log
| Tool | Used for |
|---|---|
| Claude | Testing steps, debugging the admin role, reviewing auth and route code, README draft |
