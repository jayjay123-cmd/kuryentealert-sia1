// One place for all calls to your PHP API.
// Resolved relative to frontend/dist/ so requests hit ../../api/... on Apache
// while still working locally when served with Vite.
// Never hard-code http://localhost/... in your React code.

async function request(path, options = {}) {
  const cleanPath = String(path).replace(/^\/+/, '');
  const res = await fetch(`../../api/${cleanPath}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) =>
    request(path, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  put: (path, body) =>
    request(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  patch: (path, body) =>
    request(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  del: (path) =>
    request(path, {
      method: 'DELETE',
    }),
};