import { createServer } from 'node:http';
import express from 'express';
import { initDb } from './db.js';
import { authRouter } from './auth.js';
import { matchRouter } from './matches.js';
import { attachHub } from './hub.js';
import { startSimulator } from './simulator.js';
import { startCommentary } from './commentary.js';

const app = express();
app.set('trust proxy', 1); // Render sits in front, so req.ip is the real visitor
app.use(express.json({ limit: '10kb' }));
app.use(express.static('public'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/matches', matchRouter);

// Catches errors from any route so the server does not crash.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? 'bad request' : 'server error' });
});

await initDb();
const port = process.env.PORT || 3000;
const server = createServer(app);
attachHub(server);
server.listen(port, () => {
  console.log(`listening on ${port}`);
  startCommentary();
  startSimulator();
});
