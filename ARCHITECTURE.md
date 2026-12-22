<img width="991" height="915" alt="image" src="https://github.com/user-attachments/assets/5ea0359e-f022-4292-a061-136159a9e31d" /># Architecture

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

## Limitations
- One server instance: the queue, rooms and rate limits live in memory.
- If the AI is unavailable, moderation only catches listed words.
- Balls older than 3 days are deleted to save database space.
