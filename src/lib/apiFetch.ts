/** fetch for our own API: sends the user to the login page once their session has expired. */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status === 401) {
    window.location.assign('/login');
    return new Promise<Response>(() => {}); // page is navigating away
  }
  return res;
}
