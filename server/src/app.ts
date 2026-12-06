import express, { NextFunction, Request, Response } from 'express';
import { login, User, userForToken } from './users';
import { store, validate } from './workOrders';

// Lets route handlers read the logged-in user
type AuthedRequest = Request & { user?: User };

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = token ? userForToken(token) : undefined;
  if (!user) return res.status(401).json({ error: 'Not logged in or token is invalid' });
  req.user = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Only an admin can do this' });
  next();
}

export function createApp({ testMode = false } = {}) {
  const app = express();
  app.use(express.json());

  // Lets Playwright (and CI) know the server is up
  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/login', (req, res) => {
    const { username, password } = req.body ?? {};
    const token = login(username, password);
    if (!token) return res.status(401).json({ error: 'Wrong username or password' });
    const user = userForToken(token)!;
    res.json({ token, username: user.username, role: user.role });
  });

  app.get('/work-orders', requireAuth, (_req, res) => {
    res.json(store.list());
  });

  app.get('/work-orders/:id', requireAuth, (req, res) => {
    const wo = store.get(Number(req.params.id));
    if (!wo) return res.status(404).json({ error: 'Work order not found' });
    res.json(wo);
  });

  app.post('/work-orders', requireAuth, (req: AuthedRequest, res) => {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(store.create(req.body, req.user!.username));
  });

  app.put('/work-orders/:id', requireAuth, (req, res) => {
    const error = validate(req.body, true);
    if (error) return res.status(400).json({ error });
    const wo = store.update(Number(req.params.id), req.body);
    if (!wo) return res.status(404).json({ error: 'Work order not found' });
    res.json(wo);
  });

  app.delete('/work-orders/:id', requireAuth, requireAdmin, (req, res) => {
    if (!store.remove(Number(req.params.id))) return res.status(404).json({ error: 'Work order not found' });
    res.status(204).end();
  });

  // Only exists when the server runs in test mode
  if (testMode) {
    app.post('/test/reset', (_req, res) => {
      store.reset();
      res.status(204).end();
    });
  }

  // Malformed JSON and anything unexpected
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}
