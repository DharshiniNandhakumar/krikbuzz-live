import express from 'express';
import { initDb } from './db.js';
import { authRouter } from './auth.js';

const app = express();
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);

// Catches errors from any route so the server does not crash.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? 'bad request' : 'server error' });
});

await initDb();
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`listening on ${port}`));
