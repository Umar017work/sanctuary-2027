// Zero-dependency VAPID key generator for Sanctuary 2027 Web Push.
// Run: node scripts/generate-vapid.mjs
// Never commit the printed private key to GitHub!
import crypto from 'node:crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
});

const pubJwk = publicKey.export({ format: 'jwk' });
const privJwk = privateKey.export({ format: 'jwk' });

// @negrel/webpush expects JWK objects with ext: true and matching key_ops
const vapidKeysJson = {
  publicKey: {
    kty: pubJwk.kty,
    crv: pubJwk.crv,
    x: pubJwk.x,
    y: pubJwk.y,
    ext: true,
    key_ops: ['verify'],
  },
  privateKey: {
    kty: privJwk.kty,
    crv: privJwk.crv,
    x: privJwk.x,
    y: privJwk.y,
    d: privJwk.d,
    ext: true,
    key_ops: ['sign'],
  },
};

// Browser pushManager.subscribe() expects uncompressed raw 65-byte EC point (0x04 || X || Y) as base64url
const xBuf = Buffer.from(pubJwk.x, 'base64url');
const yBuf = Buffer.from(pubJwk.y, 'base64url');
const rawPublicKey = Buffer.concat([Buffer.from([0x04]), xBuf, yBuf]).toString('base64url');

const cronSecret = crypto.randomBytes(24).toString('base64url');

console.log('\n=== 1) Add to GitHub Repo Secrets (Settings -> Secrets -> Actions) ===');
console.log(`VITE_VAPID_PUBLIC_KEY=${rawPublicKey}`);

console.log('\n=== 2) Add to Supabase Edge Function Secrets ===');
console.log(`VAPID_KEYS_JSON=${JSON.stringify(vapidKeysJson)}`);
console.log(`CRON_SECRET=${cronSecret}`);
console.log('VAPID_SUBJECT=mailto:you@example.com');
console.log('\nKeep VAPID_KEYS_JSON and CRON_SECRET private — never commit them to git.\n');
