const refreshSession = () => {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${process.env.NEXT_PUBLIC_API_URL}/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((response) => response.ok)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
};

let refreshInFlight: Promise<boolean> | null = null;

export async function apiFetch(input: string, init: RequestInit = {}) {
  const options: RequestInit = { ...init, credentials: 'include' };
  const response = await fetch(input, options);
  if (response.status !== 401) {
    return response;
  }
  const refreshed = await refreshSession();
  if (!refreshed) {
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== '/login' &&
      window.location.pathname !== '/register'
    ) {
      window.location.assign('/login');
    }
    return response;
  }
  return fetch(input, options);
}
