# PassC — referencia de la API

Base: `https://api-passc.neiath.com` (en local, `http://localhost:3000`). Solo JSON.
Cómo verifica otro backend los tokens: [integracion.md](integracion.md). Variables, despliegue y operación: [despliegue.md](despliegue.md).

## Convenciones

- **Acceso**: las rutas privadas piden `Authorization: Bearer <accessToken>`. Son públicas el registro, el login, el refresh y el logout (estos dos últimos usan el refresh token), el perfil público por username, las claves públicas y `/health`.
- **Access token**: JWT firmado con Ed25519 (`alg: EdDSA`) que dura 15 minutos. Lleva `sub` (id interno del usuario), `sid` (sesión), `iss` y `aud`; no lleva correo, username ni roles. Formato completo en [integracion.md](integracion.md).
- **Sesión activa**: además de la firma, cada ruta privada comprueba en la base de datos que la sesión (`sid`) no esté cerrada ni vencida y que el usuario siga `ACTIVE`. Si no, responde 401 aunque el token no haya expirado (por ejemplo, justo después de un logout).
- **Refresh token**: opaco y de un solo uso. En navegador va en la cookie `refresh_token` (httpOnly, Path=/auth, SameSite=Strict, Secure). Los clientes nativos envían `x-token-delivery: body` en login, refresh y logout, y lo reciben y lo mandan en el cuerpo.
- **Dispositivos (familias)**: cada login abre una familia, que es un dispositivo con todas sus rotaciones. Cada refresh crea una sesión nueva dentro de la familia (otro `sid`) y revoca la anterior, así que el access token anterior deja de valer en ese momento. El cliente debe sustituirlo por el nuevo y reintentar una vez si una petición en curso recibe 401. Como `sid` cambia en cada refresh, lo único estable del usuario es `sub`.
- **Reutilización de un refresh token**: un token ya rotado que se vuelve a usar pasados más de `REFRESH_REUSE_GRACE_SECONDS` (10 por defecto) se considera robado y cierra solo la familia de ese dispositivo. Dentro de esa ventana se acepta (reintentos y pestañas simultáneas) y se crea una sesión hermana. Una sesión cerrada por otro motivo (logout, cambio de contraseña, cuenta suspendida, cierre por el usuario) solo responde 401 y no cierra nada más.
- **Cookies entre dominios**: `SameSite=Strict` funciona entre subdominios de `neiath.com`. Desde `localhost` contra la API pública, el navegador no guarda la cookie.
- **Errores**: `{ "error": "mensaje" }`. Los 400 de validación de registro y de las rutas de usuarios añaden `issues: [{ field, message }]`.
- **Códigos**: 401 No autorizado, 403 Sin permiso, 404 No encontrado, 413 cuerpo grande, 415 tipo no soportado, 429 demasiadas peticiones, 503 servidor saturado.
- **Límites**: 100 peticiones por minuto por IP en total, y los específicos de cada ruta (abajo).
- **Permisos**: ámbito `passc`. Las rutas con permiso exigen además el token.

## Auth (`/auth`)

| Método y ruta | Acceso | Cuerpo | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| POST `/auth/register` | pública | `email`, `password` (12–128) | 201 `{ uid, username }` | 409 si el correo existe. 10 por hora |
| POST `/auth/login` | pública | `email`, `password` | 200 `{ accessToken, user: { uid, username } }` (+ cookie). Modo cuerpo: también `refreshToken`, `refreshExpiresAt` | 400 datos inválidos (sin `issues`). 401 credenciales inválidas. 10 por 15 min por IP |
| POST `/auth/refresh` | cookie o cuerpo `{ refreshToken }` | — | igual que login | Rota la sesión dentro de su familia (otro `sid`). 401 `Sesión inválida` si el token no existe, venció o su sesión se cerró; sobre reutilizar un token ya rotado, ver «Reutilización». 20 por minuto |
| POST `/auth/logout` | cookie o cuerpo `{ refreshToken }` | — | 204 siempre | Cierra la familia completa (el dispositivo): su refresh token y su access token dejan de valer. 20 por minuto |
| GET `/auth/me` | token | — | `{ uid, username, email }` | |
| PUT `/auth/password` | token | `currentPassword`, `newPassword` (12–128, distinta) | 204 | 403 si la actual es incorrecta. Cierra todas las sesiones salvo la actual. 10 por 15 min |

## Users (`/users`)

| Método y ruta | Acceso | Cuerpo / consulta | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| GET `/users/me` | token | — | perfil: `uid, username, realName, alias, birthDate, gender, description, profileImage` | |
| PATCH `/users/me` | token | uno o más de `realName` (≤100), `alias` (≤50), `birthDate` (YYYY-MM-DD), `gender` (MALE/FEMALE/NA), `description` (≤500). `null` borra un campo | 204 | Rechaza campos desconocidos. 30 por minuto |
| PUT `/users/me/username` | token | `username` (`a-z 0-9 _`, 3–30, no reservado) | 204 | 409 si está tomado. 10 por hora |
| PUT `/users/me/uid` | token | `uid` (`A-Z 0-9`, 4–16, no reservado) | 204 | 409 si está tomado. 10 por hora |
| GET `/users/by-username/:username` | pública | — | `uid, username, alias, description, profileImage` | 404 si no existe. 60 por minuto |
| GET `/users` | permiso `users:read` | `page`, `limit` (≤50), `status`, `q` | `{ items: [{ uid, username, email, status, createdAt }], hasMore }` | |
| PUT `/users/:username/status` | permiso `users:suspend` | `status`: ACTIVE, SUSPENDED o DISABLED | 204 | Solo sobre usuarios de rango menor. Si no es ACTIVE, cierra todas sus sesiones. 60 por hora |

## Roles (`/roles`)

| Método y ruta | Acceso | Cuerpo | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| GET `/roles` | `roles:manage` | — | lista de roles con sus permisos | |
| POST `/roles` | `roles:manage` | `name` (2–32), `position` (1–999), `permissions` | 201 el rol | 409 nombre repetido. 20 por hora |
| PATCH `/roles/:roleId` | `roles:manage` | `name`, `position`, `permissions` (alguno) | 200 el rol | 30 por hora |
| DELETE `/roles/:roleId` | `roles:manage` | — | 204 | Borra también sus asignaciones. 30 por hora |
| PUT `/roles/:roleId/members/:username` | `roles:assign` | — | 204 | 60 por hora |
| DELETE `/roles/:roleId/members/:username` | `roles:assign` | — | 204 | 60 por hora |

**Jerarquía**: el rol y el usuario afectado deben tener un rango menor al tuyo (tu rol más alto). Solo puedes dar o quitar permisos que tú tienes. `OWNER` no se puede crear, editar ni asignar por la API.

## Sessions (`/sessions`)

| Método y ruta | Acceso | Respuesta | Notas |
| --- | --- | --- | --- |
| GET `/sessions` | token | un elemento por dispositivo (familia), el más reciente de cada uno: `id, current, ip, userAgent, createdAt, expiresAt` | `current` marca el dispositivo desde el que haces la petición |
| DELETE `/sessions/:id` | token | 204 | Cierra el dispositivo completo al que pertenece esa sesión. 404 si no es tuya. 30 por hora |
| DELETE `/sessions/others` | token | `{ closed: n }` | Cierra los demás dispositivos y conserva el actual. 400 si el token es anterior al claim `sid`. 30 por hora |

Cada sesión cerrada guarda su motivo: `ROTATED`, `LOGOUT`, `PASSWORD_CHANGED`, `REUSE_DETECTED`, `USER_REVOKED` o `ACCOUNT_STATUS`. La API no los expone; sirven para auditar y para decidir qué hace un refresh con una sesión cerrada.

## Claves públicas

| Método y ruta | Acceso | Respuesta | Notas |
| --- | --- | --- | --- |
| GET `/.well-known/jwks.json` | pública | `{ keys: [{ kty: "OKP", crv: "Ed25519", x, kid, use: "sig", alg: "EdDSA" }] }` | Tipo `application/jwk-set+json`. Caché pública de 5 minutos. 120 por minuto. Solo contiene la clave pública |

## Infraestructura

| Método y ruta | Acceso | Respuesta |
| --- | --- | --- |
| GET `/health` | pública | `{ "status": "ok" }`, o 503 si el servidor está saturado |