// Shared settings for all tests
export const API_URL = 'http://localhost:3001';
export const WEB_URL = 'http://localhost:5173';

export const USERS = {
  admin: { username: 'admin', password: 'admin123' },
  user: { username: 'user', password: 'user123' },
} as const;

export type Role = keyof typeof USERS;

// Saved browser login state, written once by tests/setup/auth.setup.ts
export const AUTH_FILE: Record<Role, string> = {
  admin: 'playwright/.auth/admin.json',
  user: 'playwright/.auth/user.json',
};
