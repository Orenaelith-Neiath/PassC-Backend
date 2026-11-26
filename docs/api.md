# PassC — referencia de la API

Base: `https://passc.neiath.com`. Solo JSON.

## Convenciones

- **Acceso**: las rutas privadas piden `Authorization: Bearer <accessToken>`. El token dura 15 minutos y lleva `sub` (usuario) y `sid` (sesión).
- **Refresh token**: en navegador va en la cookie `refresh_token` (httpOnly, Path=/auth, SameSite=Strict, Secure). Los clientes nativos envían `x-token-delivery: body` en login, refresh y logout, y lo reciben y lo mandan en el cuerpo.
- **Errores**: `{ "error": "mensaje" }`. Los 400 de validación añaden `issues: [{ field, message }]`.
- **Códigos**: 401 No autorizado, 403 Sin permiso, 404 No encontrado, 413 cuerpo grande, 415 tipo no soportado, 429 demasiadas peticiones, 503 servidor saturado.
- **Límites**: 100 peticiones por minuto por IP en total, y los específicos de cada ruta (abajo).
- **Permisos**: ámbito `passc`. Las rutas con permiso exigen además el token.

## Auth (`/auth`)

| Método y ruta | Acceso | Cuerpo | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| POST `/auth/register` | pública | `email`, `password` (12–128) | 201 `{ uid, username }` | 409 si el correo existe. 10 por hora |
| POST `/auth/login` | pública | `email`, `password` | 200 `{ accessToken, user }` (+ cookie). Modo cuerpo: también `refreshToken`, `refreshExpiresAt` | 401 credenciales inválidas. 10 por 15 min |
| POST `/auth/refresh` | cookie o cuerpo `{ refreshToken }` | — | igual que login | Rota el token. Un token ya usado cierra todas las sesiones. 20 por minuto |
| POST `/auth/logout` | cookie o cuerpo `{ refreshToken }` | — | 204 siempre | 20 por minuto |
| GET `/auth/me` | token | — | `{ uid, username, email }` | |
| PUT `/auth/password` | token | `currentPassword`, `newPassword` (12–128, distinta) | 204 | 403 si la actual es incorrecta. Cierra las demás sesiones. 10 por 15 min |

## Users (`/users`)

| Método y ruta | Acceso | Cuerpo / consulta | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| GET `/users/me` | token | — | perfil: `uid, username, realName, alias, birthDate, gender, description, profileImage` | |
| PATCH `/users/me` | token | uno o más de `realName` (≤100), `alias` (≤50), `birthDate` (YYYY-MM-DD), `gender` (MALE/FEMALE/NA), `description` (≤500). `null` borra un campo | 204 | Rechaza campos desconocidos. 30 por minuto |
| PUT `/users/me/username` | token | `username` (`a-z 0-9 _`, 3–30, no reservado) | 204 | 409 si está tomado. 10 por hora |
| PUT `/users/me/uid` | token | `uid` (`A-Z 0-9`, 4–16, no reservado) | 204 | 409 si está tomado. 10 por hora |
| GET `/users/by-username/:username` | pública | — | `uid, username, alias, description, profileImage` | 404 si no existe. 60 por minuto |
| GET `/users` | permiso `users:read` | `page`, `limit` (≤50), `status`, `q` | `{ items: [{ uid, username, email, status, createdAt }], hasMore }` | |
| PUT `/users/:username/status` | permiso `users:suspend` | `status`: ACTIVE, SUSPENDED o DISABLED | 204 | Solo sobre usuarios de rango menor. Si no es ACTIVE, cierra sus sesiones. 60 por hora |

## Roles (`/roles`)

| Método y ruta | Acceso | Cuerpo | Respuesta | Notas |
| --- | --- | --- | --- | --- |
| GET `/roles` | `roles:manage` | — | lista de roles con sus permisos | |
| POST `/roles` | `roles:manage` | `name` (2–32), `position` (1–999), `permissions` | 201 el rol | 409 nombre repetido. 20 por hora |
| PATCH `/roles/:roleId` | `roles:manage` | `name`, `position`, `permissions` (alguno) | 200 el rol | 30 por hora |
| DELETE `/roles/:roleId` | `roles:manage` | — | 204 | Borra también sus asignaciones |
| PUT `/roles/:roleId/members/:username` | `roles:assign` | — | 204 | 60 por hora |
| DELETE `/roles/:roleId/members/:username` | `roles:assign` | — | 204 | 60 por hora |

**Jerarquía**: el rol y el usuario afectado deben tener un rango menor al tuyo (tu rol más alto). Solo puedes dar o quitar permisos que tú tienes. `OWNER` no se puede crear, editar ni asignar por la API.

## Sessions (`/sessions`)

| Método y ruta | Acceso | Respuesta | Notas |
| --- | --- | --- | --- |
| GET `/sessions` | token | sesiones activas: `id, current, ip, userAgent, createdAt, expiresAt` | |
| DELETE `/sessions/:id` | token | 204 | 404 si no es tuya |
| DELETE `/sessions/others` | token | `{ closed: n }` | Conserva la sesión actual |

## Infraestructura

| Método y ruta | Acceso | Respuesta |

|---|---|---|
| GET `/health` | pública | `{ "status": "ok" }`, o 503 si el servidor está saturado |
