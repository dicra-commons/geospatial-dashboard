// Runnable check for parseSharedKey, no test runner in this repo:
//   node --experimental-strip-types src/utils/decrypt.check.mjs
import { CompactEncrypt, compactDecrypt } from 'jose';
import { webcrypto } from 'node:crypto';
import assert from 'node:assert/strict';
import { parseSharedKey } from './decrypt.ts';

const key = webcrypto.getRandomValues(new Uint8Array(32));
const b64 = Buffer.from(key).toString('base64'); // the form the API stores
const py = "b'" + [...key].map((b) => '\\x' + b.toString(16).padStart(2, '0')).join('') + "'"; // legacy form

assert.deepEqual([...parseSharedKey(b64)], [...key]);
assert.deepEqual([...parseSharedKey(py)], [...key]);
assert.deepEqual([...parseSharedKey(' ' + b64 + '\n')], [...key]);

const token = await new CompactEncrypt(new TextEncoder().encode(JSON.stringify({ ok: 1 })))
  .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
  .encrypt(key);
const { plaintext } = await compactDecrypt(token, parseSharedKey(b64));
assert.equal(new TextDecoder().decode(plaintext), '{"ok":1}');
console.log('decrypt.check: ok');
