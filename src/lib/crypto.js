// Lightweight "encryption simulation" using Web Crypto AES-GCM.
// Produces base64 strings prefixed with "enc:" so the server stores opaque ciphertext.

function strToBuf(str) {
  return new TextEncoder().encode(str);
}
function bufToStr(buf) {
  return new TextDecoder().decode(buf);
}
function toBase64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function fromBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

export function getOrCreateChatKey(chatId) {
  const keyId = `tw_chat_key_${chatId}`;
  let raw = localStorage.getItem(keyId);
  if (!raw) {
    // 32 random bytes base64
    const arr = crypto.getRandomValues(new Uint8Array(32));
    raw = toBase64(arr);
    localStorage.setItem(keyId, raw);
  }
  return raw;
}

async function importKey(b64) {
  const raw = fromBase64(b64);
  return await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function encryptMessage(payload, keyB64) {
  try {
    if (!payload?.content) return payload;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await importKey(keyB64);
    const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, strToBuf(payload.content));
    const packed = `${toBase64(iv)}:${toBase64(enc)}`;
    return { ...payload, content: `enc:${packed}` };
  } catch {
    return payload; // fallback, store plaintext
  }
}

export async function decryptMessage(message, keyB64) {
  try {
    if (!message?.content || !String(message.content).startsWith('enc:')) return message;
    const packed = String(message.content).slice(4);
    const [ivB64, ctB64] = packed.split(':');
    const iv = new Uint8Array(fromBase64(ivB64));
    const key = await importKey(keyB64);
    const ptBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, fromBase64(ctB64));
    const content = bufToStr(ptBuf);
    return { ...message, content };
  } catch {
    return message; // on failure show ciphertext
  }
}


