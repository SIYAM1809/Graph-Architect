export function apiOrigin() {
  return (
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    'http://' + window.location.hostname + ':5000'
  );
}
export async function account<T>(path: string, data?: object): Promise<T> {
  const response = await fetch(apiOrigin() + '/account/' + path, {
    credentials: 'include',
    cache: 'no-store',
    method: data ? 'POST' : 'GET',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!response.ok)
    throw Error(
      response.status === 409
        ? 'The project changed or reached a limit. Refresh and retry.'
        : response.status === 404
          ? 'Invitation or item unavailable. It may have expired.'
          : 'Unable to complete this action. Check your project access.',
    );
  return response.json();
}
