
# Architecture

One Node.js service (Express + ws) with PostgreSQL, deployed on Render.

```mermaid
flowchart LR
  B[Mobile web page] -- REST --> S[Express server]
  S -- WebSocket --> B
  Sim[Match simulator] --> S
  S --> DB[(PostgreSQL)]
  S -.-> AI[Groq LLM]
```

## Key decisions
**No lost or repeated balls.** Every ball has an increasing `seq`. A reconnecting client sends the last one it saw. The server buffers live messages while it reads the missed balls from the database, then skips duplicates.

**Ordered writes.** Balls and predictions go through one queue, so an over cannot start between the lock check and the save.

**Restart safe.** The simulator resumes from the last ball in the database.

**AI cannot invent numbers.** For "Ask the match", the AI only classifies the question. Numbers come from SQL and our code builds the sentence. Commentary lines are generated in advance with name blanks, and lines containing digits are rejected.

**AI is optional.** Calls time out after 4 seconds. Commentary falls back to built-in lines. Moderation always blocks a fixed word list.

**Security.** Passwords are hashed with bcrypt, signup cannot set a role, SQL is parameterised, the page renders user text with `textContent`, and chat and questions are rate limited.

## Data model
| Table | Holds | Notes |
|---|---|---|
| users | email, password hash, name, role | email is unique; role is fan or admin |
| matches | id, name | one demo match |
| balls | seq, game, innings, over, ball, runs, wicket, commentary, score | seq only increases |
| predictions | user, match, game, innings, over, bucket, points | one per fan per over |
| chat_messages | match, user, text, time | |

`game` counts each replay of the looping match.

## Trade-offs
| Choice | Why | Cost |
|---|---|---|
| Score stored on every ball | Reading the score is one row | Repeated data |
| State kept in one server's memory | Simple and fast | Cannot run two instances without Redis |
| Commentary lines made in advance | A slow AI never delays a ball | Less variety |
| AI only classifies questions | It cannot invent numbers | Limited question types |
| Plain HTML page | No build step | Harder to grow |

## At 100,000 fans
The single server would break first, because it holds every WebSocket. The next step is several instances sharing balls through Redis, with one running the simulator.

## Limitations
- One server instance: the queue, rooms and rate limits live in memory.
- If the AI is unavailable, moderation only catches listed words.
- Balls older than 6 hours are deleted to save database space.

