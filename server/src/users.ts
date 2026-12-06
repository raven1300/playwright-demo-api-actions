import { randomUUID } from 'node:crypto';

export type Role = 'admin' | 'user';

export interface User {
  username: string;
  password: string;
  role: Role;
}

// Two fixed demo users. Plain-text passwords are fine for a demo app only.
export const USERS: User[] = [
  { username: 'admin', password: 'admin123', role: 'admin' },
  { username: 'user', password: 'user123', role: 'user' },
];

// token -> user, kept in memory
const sessions = new Map<string, User>();

export function login(username: unknown, password: unknown): string | null {
  const user = USERS.find((u) => u.username === username && u.password === password);
  if (!user) return null;
  const token = randomUUID();
  sessions.set(token, user);
  return token;
}

export function userForToken(token: string): User | undefined {
  return sessions.get(token);
}
