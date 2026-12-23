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
Needs Node.js 22+ and PostgreSQL. The variables are listed in `.env.example`.

```bash
npm install
export DATABASE_URL=postgres://user:password@localhost:5432/krikbuzz
export JWT_SECRET=any-long-random-text
export GROQ_API_KEY=your-key   # optional
npm start                      # http://localhost:3000
npm test                       # unit tests, no database needed
BASE_URL=http://localhost:3000 npm test   # adds contract tests
node scripts/fans.js http://localhost:3000   # 50-client load test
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
| Fan | fan4@krikbuzz.test | CricTest#4826 |

## Feature status
| Feature | Status |
|---|---|
| Sign up, log in, admin role | Working |
| Live score and ball-by-ball feed | Working |
| Reconnect catch-up | Checked on the live app, no gaps |
| 50 clients on the live app | No missed or repeated balls |
| Predictions and leaderboard | Working |
| Fan chat and moderation | Working; rate limit covered by contract tests |
| Ask the match | Top scorer checked on the live app; score checked by contract tests |
| AI commentary | Working, some wording is awkward |
| Offline scorecard (PWA) | Working |
| Push notifications, voice ask, Redis scaling, innings summary | Not built |

## AI usage log
| Tool | Used for |
|---|---|
| Claude (Anthropic) | Writing application code, tests and documents; guiding setup, testing and debugging |
| Groq LLM (inside the app) | Commentary lines, question classification, chat moderation |

My part: set up GitHub, Render, Supabase, Groq and UptimeRobot, added the files, and ran the checks on the live app.


