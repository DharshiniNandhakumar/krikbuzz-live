import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { rateLimiter } from './limit.js';

const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error('JWT_SECRET is missing');

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });
const sign = (u) => jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: '7d' });

export const authRouter = Router();

// Slows down password guessing: 10 tries a minute for one email from one address.
const allowLogin = rateLimiter(10, 60000);

authRouter.post('/signup', async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (![email, password, name].every((v) => typeof v === 'string' && v.trim()))
    return res.status(400).json({ error: 'email, password and name are required' });
  if (password.length < 6 || password.length > 72)
    return res.status(400).json({ error: 'password must be 6 to 72 characters' });
  const hash = await bcrypt.hash(password, 10);
  // Role is never read from the request, so nobody can sign up as admin.
  const { rows } = await pool.query(
    'INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING *',
    [email.trim().toLowerCase(), hash, name.trim()]
  );
  if (!rows[0]) return res.status(409).json({ error: 'email already registered' });
  res.status(201).json({ token: sign(rows[0]), user: publicUser(rows[0]) });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string')
    return res.status(400).json({ error: 'email and password are required' });
  if (!allowLogin(`${req.ip} ${email.trim().toLowerCase()}`))
    return res.status(429).json({ error: 'too many tries, wait a minute' });
  const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email.trim().toLowerCase()]);
  if (!rows[0] || !(await bcrypt.compare(password, rows[0].password_hash)))
    return res.status(401).json({ error: 'wrong email or password' });
  res.json({ token: sign(rows[0]), user: publicUser(rows[0]) });
});

// Middleware: needs a valid Bearer token. Pass a role to restrict further.
export const requireAuth = (role) => (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  try {
    req.user = jwt.verify(token, SECRET);
  } catch {
    return res.status(401).json({ error: 'login required' });
  }
  if (role && req.user.role !== role) return res.status(403).json({ error: 'forbidden' });
  next();
};
