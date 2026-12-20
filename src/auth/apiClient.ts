import type { User } from 'firebase/auth';

export type ActiveTokenSource =
  | { type: 'firebase'; user: User }
  | { type: 'guest'; token: string }
  | null;

let activeTokenSource: ActiveTokenSource = null;

export function setActiveTokenSource(source: ActiveTokenSource): void {
  activeTokenSource = source;
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined)
  );

  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'smart-meal');
  }

  if (!headers.has('Authorization') && activeTokenSource) {
    if (activeTokenSource.type === 'firebase') {
      try {
        const idToken = await activeTokenSource.user.getIdToken();
        if (idToken) {
          headers.set('Authorization', `Bearer ${idToken}`);
        }
      } catch {
        // Proceed without token if refresh is temporarily unavailable
      }
    } else if (activeTokenSource.type === 'guest' && activeTokenSource.token) {
      headers.set('Authorization', `Bearer ${activeTokenSource.token}`);
    }
  }

  return window.fetch(input, {
    ...init,
    headers,
    credentials: init?.credentials ?? 'same-origin',
  });
}
