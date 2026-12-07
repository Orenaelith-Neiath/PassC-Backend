// src\modules\jwks\contract\jwks.contract.ts

export interface Jwk {
    kty: 'OKP';
    crv: 'Ed25519';
    x: string;
    kid: string;
    use: 'sig';
    alg: 'EdDSA';
}

export interface JwkSet {
    keys: Jwk[];
}