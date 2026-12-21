import type { Round } from '../../shared/types';
import { store } from './store';

export interface Config { launch: string; days: number; pro: boolean; prices: { monthly: string; yearly: string }; trialDays: number; restoreByEmail: boolean }
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = store.get().pro?.token;
  const headers: Record<string, string> = { ...(init.body ? { 'content-type': 'application/json' } : {}) };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as any).error || 'Something went wrong');
  return data as T;
}
const post = <T>(path: string, body: unknown) => call<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const api = {
  config: () => call<Config>('/api/config'),
  round: (date: string) => call<Round>(`/api/round?date=${date}`),
  practice: () => call<Round>('/api/practice'),
  score: (date: string, score: number) => post<{ stats: { players: number; average: number; beat: number | null } | null }>('/api/score', { date, score }),
  checkout: (plan: 'monthly' | 'yearly') => post<{ url: string }>('/api/pro/checkout', { plan }),
  claim: (session_id: string) => post<{ token: string; email: string | null }>('/api/pro/claim', { session_id }),
  refresh: () => post<{ token: string }>('/api/pro/refresh', {}),
  portal: () => post<{ url: string }>('/api/pro/portal', {}),
  restore: (email: string) => post<{ ok: boolean }>('/api/pro/restore', { email }),
  redeem: (restore: string) => post<{ token: string }>('/api/pro/redeem', { restore }),
};
