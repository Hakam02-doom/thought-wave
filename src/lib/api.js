const API_BASE = (process.env.REACT_APP_API_BASE || '').replace(/\/$/, '');

function authHeaders() {
  const headers = {};
  const token = localStorage.getItem('tw_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

export async function apiGet(path) {
  const base = API_BASE ? `${API_BASE}` : '';
  const res = await fetch(`${base}/api${path}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export async function apiPost(path, body) {
  const base = API_BASE ? `${API_BASE}` : '';
  const res = await fetch(`${base}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export async function apiPatch(path, body) {
  const base = API_BASE ? `${API_BASE}` : '';
  const res = await fetch(`${base}/api${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}


