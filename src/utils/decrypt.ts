import { compactDecrypt } from 'jose';

/**
 * Convert Python b'\x00\xFF...' key to Uint8Array
 */
function pythonBytesToUint8Array(str: string): Uint8Array {
  const cleaned = str.replace(/^b'|b"|"$|'$/g, '');
  const bytes: number[] = [];

  for (let i = 0; i < cleaned.length; ) {
    if (cleaned[i] === '\\' && cleaned[i + 1] === 'x') {
      bytes.push(parseInt(cleaned.substring(i + 2, i + 4), 16));
      i += 4;
    } else {
      bytes.push(cleaned.charCodeAt(i));
      i++;
    }
  }

  return new Uint8Array(bytes);
}

/**
 * The API keeps the key base64 encoded (32 bytes as 44 chars) and decodes it
 * before use, so accept that form as well as the Python bytes literal.
 */
export function parseSharedKey(str: string): Uint8Array {
  const s = str.trim();
  if (/^b['"]/.test(s)) return pythonBytesToUint8Array(s);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

export async function decryptJose(jweToken: string) {
  const shared = import.meta.env.VITE_REACT_JOSE_KEY;
  if (!shared) throw new Error('Missing VITE_REACT_JOSE_KEY');

  const key = parseSharedKey(shared);

  // ❗ DO NOT TOUCH THE TOKEN
  const token = jweToken.trim();

  const { plaintext } = await compactDecrypt(token, key);

  const decoded = new TextDecoder().decode(plaintext);
  return JSON.parse(decoded);
}
