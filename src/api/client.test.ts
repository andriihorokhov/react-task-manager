// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './client';

const API = 'https://api.test';
const refreshUrl = `${API}/refresh`;
const assign = vi.fn();
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', API);
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('window', { location: { pathname: '/tasks', assign } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  assign.mockReset();
});

function refreshCalls() {
  return fetchMock.mock.calls.filter(([url]) => url === refreshUrl).length;
}

describe('apiFetch', () => {
  it('refreshes once after a 401 and retries the request', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response('[]', { status: 200 }));

    const response = await apiFetch(`${API}/tasks`);

    expect(response.status).toBe(200);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${API}/tasks`,
      refreshUrl,
      `${API}/tasks`,
    ]);
    expect(assign).not.toHaveBeenCalled();
  });

  it('sends the user to /login when the refresh fails', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));

    const response = await apiFetch(`${API}/tasks`);

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(assign).toHaveBeenCalledWith('/login');
  });

  it('shares one refresh between requests that get 401 together', async () => {
    let finishRefresh: (response: Response) => void = () => {};
    const seen = new Set<string>();
    fetchMock.mockImplementation((url: string) => {
      if (url === refreshUrl) {
        return new Promise<Response>((resolve) => {
          finishRefresh = resolve;
        });
      }
      const status = seen.has(url) ? 200 : 401;
      seen.add(url);
      return Promise.resolve(new Response(null, { status }));
    });

    const both = Promise.all([apiFetch(`${API}/tasks`), apiFetch(`${API}/me`)]);
    await vi.waitFor(() => expect(refreshCalls()).toBe(1));
    finishRefresh(new Response(null, { status: 204 }));
    const responses = await both;

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(refreshCalls()).toBe(1);
  });
});
