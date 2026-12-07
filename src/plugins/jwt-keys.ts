// src\plugins\jwt-keys.ts

import { createHash, createPrivateKey, createPublicKey } from 'node:crypto';

// Ed25519 se llama "EdDSA" en fast-jwt (la base de @fastify/jwt).
export const JWT_ALGORITHM = 'EdDSA';

export interface PublicJwk {
    kty: 'OKP';
    crv: 'Ed25519';
    x: string;
    kid: string;
    use: 'sig';
    alg: 'EdDSA';
}

export interface JwtKeys {
    privatePem: string;
    publicPem: string;
    kid: string;
    jwk: PublicJwk;
}

export function loadJwtKeys(privateKeyBase64: string): JwtKeys {
    const priv = createPrivateKey(Buffer.from(privateKeyBase64, 'base64'));
    const pub = createPublicKey(priv);

    const raw = pub.export({ format: 'jwk' });
    if (raw.kty !== 'OKP' || raw.crv !== 'Ed25519' || !raw.x) throw new Error('JWT_PRIVATE_KEY debe ser Ed25519');
    const x = raw.x;

    // kid = huella SHA-256 de la clave pública (RFC 7638): estable y sin variable extra que sincronizar.
    const kid = createHash('sha256').update(JSON.stringify({ crv: 'Ed25519', kty: 'OKP', x })).digest('base64url');

    return {
        privatePem: priv.export({ type: 'pkcs8', format: 'pem' }).toString(),
        publicPem: pub.export({ type: 'spki', format: 'pem' }).toString(),
        kid,
        jwk: { kty: 'OKP', crv: 'Ed25519', x, kid, use: 'sig', alg: JWT_ALGORITHM },
    };
}

export const publicJwks = (privateKeyBase64: string) => ({ keys: [loadJwtKeys(privateKeyBase64).jwk] });