import { useState } from 'react';
import { loadSession, saveSession, Session } from './api';
import { LoginPage } from './LoginPage';
import { WorkOrdersPage } from './WorkOrdersPage';

export function App() {
  const [session, setSession] = useState<Session | null>(loadSession);

  function handleLogin(s: Session) {
    saveSession(s);
    setSession(s);
  }

  function handleLogout() {
    saveSession(null);
    setSession(null);
  }

  return session ? (
    <WorkOrdersPage session={session} onLogout={handleLogout} />
  ) : (
    <LoginPage onLogin={handleLogin} />
  );
}
