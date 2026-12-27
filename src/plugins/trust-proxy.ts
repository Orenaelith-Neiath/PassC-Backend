// src\plugins\trust-proxy.ts

/**
 * En quién confiar para leer la IP del cliente de X-Forwarded-For.
 * Solo en proxys locales (cloudflared y la red de Docker): la IP del cliente es la primera, de derecha a
 * izquierda, que no sea local. Lo que el cliente escriba a la izquierda se ignora.
 */
export const trustedProxies = (behindProxy: boolean) => (behindProxy ? 'loopback, uniquelocal' : false);