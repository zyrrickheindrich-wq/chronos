import { LoginCredentials, User } from '../types';
import { API_BASE_URL } from '../config';

export class Authentification {
  async login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
    const url = `${API_BASE_URL}/api/auth/login`;
    // eslint-disable-next-line no-console
    console.log('[auth.fetch] REQUEST', { url, method: 'POST' });
    let r: Response;
    try {
      r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password,
      }),
      });
    } catch (e: any) {
      // eslint-disable-next-line no-console
      console.log('[auth.fetch] NETWORK_ERROR', { url, message: e?.message });
      throw e;
    }

    // eslint-disable-next-line no-console
    console.log('[auth.fetch] RESPONSE', { url, status: r.status, ok: r.ok });

    if (!r.ok) {
      const msg = (await r.json().catch(() => null))?.message;
      throw new Error(msg || `Erreur de connexion (${r.status})`);
    }

    const payload = (await r.json()) as { token: string; user: { id: number; email: string; role: string } };

    const user: User = {
      id: String(payload.user.id),
      email: payload.user.email,
      role: String(payload.user.role).toLowerCase() === 'admin' ? 'admin' : 'ra',
      createdAt: new Date().toISOString(),
    };

    return { user, token: payload.token };
  }

  async validateToken(token: string): Promise<User> {
    const url = `${API_BASE_URL}/api/auth/me`;
    // eslint-disable-next-line no-console
    console.log('[auth.fetch] REQUEST', {
      url,
      method: 'GET',
      hasAuthHeader: true,
      tokenLen: token?.length || 0,
    });
    let r: Response;
    try {
      r = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      });
    } catch (e: any) {
      // eslint-disable-next-line no-console
      console.log('[auth.fetch] NETWORK_ERROR', { url, message: e?.message });
      throw e;
    }

    // eslint-disable-next-line no-console
    console.log('[auth.fetch] RESPONSE', { url, status: r.status, ok: r.ok });

    if (!r.ok) {
      const msg = (await r.json().catch(() => null))?.message;
      throw new Error(msg || `Token invalide (${r.status})`);
    }

    const me = (await r.json()) as { id: number; email: string; role: string; createdAt: string };
    return {
      id: String(me.id),
      email: me.email,
      role: String(me.role).toLowerCase() === 'admin' ? 'admin' : 'ra',
      createdAt: me.createdAt,
    };
  }

  async logout(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
