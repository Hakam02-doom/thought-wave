export async function apiGet(path) {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}

export async function apiPost(path, body) {
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error('Request failed');
  return res.json();
}


