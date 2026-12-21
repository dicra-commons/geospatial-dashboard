const SECRET_KEY = 'misteo_geospatial_key';

const FIELDS = ['category', 'layers', 'type', 'boundary', 'date', 'v'];

/**
 * Encrypts app state selections into an ultra-short pipe-delimited XOR base64 format.
 */
export const encryptQuery = (data: Record<string, string>): string => {
  const parts = FIELDS.map((field) => data[field] || '');
  const rawStr = parts.join('|');

  const encoder = new TextEncoder();
  const bytes = encoder.encode(rawStr);
  const keyBytes = encoder.encode(SECRET_KEY);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] ^= keyBytes[i % keyBytes.length];
  }

  let binString = '';
  for (let i = 0; i < bytes.length; i++) {
    binString += String.fromCharCode(bytes[i]);
  }

  return btoa(binString)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

/**
 * Decrypts a base64 query string. Supports both the new short pipe-delimited format
 * and the legacy JSON format for complete backward compatibility.
 */
export const decryptQuery = (str: string): Record<string, string> | null => {
  if (!str) return null;
  try {
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }

    const binString = atob(base64);
    const bytes = new Uint8Array(binString.length);
    for (let i = 0; i < binString.length; i++) {
      bytes[i] = binString.charCodeAt(i);
    }

    const encoder = new TextEncoder();
    const keyBytes = encoder.encode(SECRET_KEY);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] ^= keyBytes[i % keyBytes.length];
    }

    const decoder = new TextDecoder();
    const decryptedStr = decoder.decode(bytes);

    // Backward compatibility: If it is the legacy JSON format, parse it
    if (decryptedStr.trim().startsWith('{')) {
      return JSON.parse(decryptedStr);
    }

    // Pipe-delimited format
    const parts = decryptedStr.split('|');
    if (parts.length !== FIELDS.length) return null;

    const data: Record<string, string> = {};
    FIELDS.forEach((field, index) => {
      if (parts[index]) {
        data[field] = parts[index];
      }
    });
    return data;
  } catch (e) {
    return null;
  }
};

/**
 * Validates a parsed selection payload to prevent schema violations, invalid versions,
 * or missing mandatory parameters.
 */
export const validateQuery = (data: any): boolean => {
  if (!data || typeof data !== 'object') return false;

  // 1. Schema Validation (check if keys are allowed)
  const allowedKeys = ['category', 'layers', 'type', 'boundary', 'date', 'v'];
  const keys = Object.keys(data);
  const hasInvalidKeys = keys.some((k) => !allowedKeys.includes(k));
  if (hasInvalidKeys) return false;

  // 2. Version Validation
  if (data.v && String(data.v) !== '1') return false;

  // 3. Required Field Validation
  if (!data.category || !data.layers) return false;

  return true;
};
