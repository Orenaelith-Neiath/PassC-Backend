# Integración de otros backends con PassC

PassC autentica a los usuarios de todo el ecosistema Neiath y emite los tokens. Cada backend (tienda, hospital, etc.) tiene su propia base de datos y sus propios roles, y **verifica los tokens por sí mismo** con la clave pública de PassC: no llama a PassC en cada petición y no comparte ningún secreto.

## Flujo

1. El cliente inicia sesión en PassC (`POST /auth/login`) y recibe un access token.
2. El cliente llama al backend X con `Authorization: Bearer <accessToken>`.
3. El backend X verifica el token con el JWKS de PassC y lee `sub`.
4. X busca a ese usuario en su propia base (por `sub`) y aplica sus propios roles.
5. Si X necesita datos del perfil (nombre, correo), los pide a PassC (ver «Datos del usuario»); no los guarda.

## Datos de configuración del backend X

| Dato | Valor |
| --- | --- |
| JWKS | `https://api-passc.neiath.com/.well-known/jwks.json` |
| Emisor (`iss`) | `https://passc.neiath.com` (es un identificador, no una URL que se visite) |
| Audiencia (`aud`) | `neiath` |
| Algoritmo | `EdDSA` (Ed25519) |

Guárdalos en el `.env` de X, por ejemplo `PASSC_JWKS_URL`, `PASSC_ISSUER` y `PASSC_AUDIENCE`.

## Formato del token

Header:

```json
{ "alg": "EdDSA", "typ": "at+jwt", "kid": "<huella SHA-256 de la clave pública>" }
```

Payload:

```json
{ "sub": "<id interno del usuario>", "sid": "<id de sesión>", "iss": "https://passc.neiath.com", "aud": "neiath", "iat": 1796680000, "exp": 1796680900 }
```

- `sub` es el id interno e inmutable del usuario: **es la llave que X debe guardar**. `uid` y `username` los puede cambiar el usuario y nunca deben usarse como llave.
- `sid` identifica la sesión de PassC y **cambia en cada refresh**: X no debe guardarlo ni usarlo como llave.
- El token va firmado, no cifrado: cualquiera que lo tenga puede leer `sub` y `sid`. Por eso no lleva correo, username ni roles.

## Qué debe comprobar X (todo es obligatorio)

1. La firma, con la clave del JWKS cuyo `kid` coincide con el del header.
2. El algoritmo: solo `EdDSA`. Rechazar `none`, HS256 y cualquier otro.
3. `iss`, `aud` y `exp` válidos.
4. `typ` del header igual a `at+jwt`.
5. Que existan `sub` y `sid`.
6. La URL del JWKS sale de la configuración de X, nunca del token: ignorar las cabeceras `jku`, `jwk` y `x5u`.

## Ejemplo (Node con `jose`)

Ejemplo de referencia: revisa la versión de `jose` al instalarlo.

```ts
import { createRemoteJWKSet, jwtVerify } from 'jose';

const jwks = createRemoteJWKSet(new URL(process.env.PASSC_JWKS_URL!), {
    cooldownDuration: 30_000,
    cacheMaxAge: 600_000,
});

export async function verifyPassCToken(token: string) {
    const { payload } = await jwtVerify(token, jwks, {
        issuer: process.env.PASSC_ISSUER,
        audience: process.env.PASSC_AUDIENCE,
        algorithms: ['EdDSA'],
        typ: 'at+jwt',
        requiredClaims: ['sub', 'sid', 'exp'],
    });
    return { userId: payload.sub as string, sessionId: payload.sid as string };
}
```

## Datos del usuario

El token solo trae `sub` y `sid`. Hoy X puede pedir los datos a PassC reenviando el mismo access token del usuario:

| Ruta | Devuelve |
| --- | --- |
| `GET /auth/me` | `uid`, `username`, `email` |
| `GET /users/me` | `uid`, `username`, `realName`, `alias`, `birthDate`, `gender`, `description`, `profileImage` |

X no debe guardar esos datos: guarda solo `sub` y los pide cuando los necesite.

Mientras la audiencia sea compartida, reenviar el token da a X los mismos permisos que tiene el usuario sobre PassC (por ejemplo, cambiar su perfil o cerrar sus sesiones). Hazlo solo desde backends propios y de confianza. Un endpoint de perfil por `sub` con credencial de servicio está pendiente y lo reemplazará.

## Clientes

- **Navegador**: el refresh token va en una cookie httpOnly; el código del cliente no necesita tocarlo.
- **Apps nativas y juegos**: modo cuerpo (`x-token-delivery: body`). Guardar el refresh token en el almacenamiento seguro de la plataforma.

## Limitaciones actuales

- **Revocación**: X verifica de forma local, así que un logout o una sesión cerrada en PassC tarda hasta 15 minutos (lo que queda de vida del access token) en notarse en X.
- **Perfil**: no existe todavía un endpoint para que X pida el perfil de un `sub` con credencial de servicio; mientras tanto, ver «Datos del usuario».
- **Audiencia**: `neiath` es compartida por todo el ecosistema.
- **Clave de firma**: hay una sola y no hay rotación implementada. El JWKS ya es una lista y cada token lleva `kid`, así que X debe elegir la clave por `kid` y volver a descargar el JWKS si aparece un `kid` desconocido. Cambiar la clave invalida todos los access tokens vigentes; los clientes se renuevan con su refresh token.