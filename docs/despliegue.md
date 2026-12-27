# Despliegue y operación

## Variables de entorno

Se validan al arrancar (`src/plugins/env.ts`); si falta alguna o es inválida, el servidor no inicia.

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `PORT` | no (3000) | Puerto |
| `HOST` | no (127.0.0.1) | En Docker, el compose lo fija en 0.0.0.0 |
| `TRUST_PROXY` | no (false) | `true` solo detrás del túnel. Confía únicamente en proxys locales (cloudflared y Docker) para leer la IP del cliente |
| `METRICS_ENABLED` | no (false) | Activa las métricas |
| `DATABASE_URL` | sí | Cadena `postgres://` o `postgresql://` |
| `CORS_ORIGINS` | sí | Orígenes permitidos, separados por coma, sin barra final |
| `COOKIE_SECRET` | sí | Mínimo 32 caracteres |
| `COOKIE_SECURE` | no (true) | `false` solo en desarrollo con http |
| `JWT_PRIVATE_KEY` | sí | Clave privada Ed25519 en PEM codificado en base64 (una línea). La pública se deriva de ella |
| `JWT_ISSUER` | sí | Valor del claim `iss` |
| `JWT_AUDIENCE` | sí | Valor del claim `aud` |
| `ACCESS_TOKEN_EXPIRES_IN` | sí | Número y unidad `s`, `m`, `h` o `d` (ej. `15m`) |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | sí | Entre 1 y 365 |
| `REFRESH_REUSE_GRACE_SECONDS` | no (10) | Entre 0 y 120. Segundos en que un refresh token recién rotado aún se acepta (reintentos y pestañas simultáneas); pasado ese tiempo, reutilizarlo cierra la familia de ese dispositivo |
| `LOG_PRETTY` | no (false) | `true` en desarrollo |
| `OWNER_EMAIL`, `OWNER_PASSWORD` | solo para `npm run seed` | Borrar `OWNER_PASSWORD` después del seed |

Reglas: los secretos solo van en `.env` (permisos 600, fuera de git). Nunca se duplican en `environment:` de `docker-compose.yml`, porque ese bloque gana sobre `.env`. No dejes copias del `.env` (como `.env.bak`) en el servidor ni contraseñas escritas en comandos de la terminal.

## Claves JWT

- Generar: `node scripts/generate-jwt-key.mjs` (cualquier equipo con Node) o, en el servidor, `openssl genpkey -algorithm ed25519 | base64 -w0`.
- Una clave distinta por entorno. La de producción se genera en el servidor y no sale de ahí.
- Cambiar la clave invalida todos los access tokens vigentes (los clientes se renuevan con su refresh token).

## Docker

- `Dockerfile` multi-etapa: dependencias, compilación, dependencias de producción y una imagen `runtime` con usuario `node` y `HEALTHCHECK`.
- `docker-compose.yml`: el servicio `migrate` ejecuta `prisma migrate deploy` y termina; `app` solo arranca si `migrate` terminó bien.
- `app` va endurecida: sistema de archivos de solo lectura, sin capacidades, `no-new-privileges`, logs rotados y puerto publicado solo en `127.0.0.1:3000`.
- Las imágenes se etiquetan con `PASSC_VERSION` (por ejemplo `passc:1.2.0` y `passc-migrate:1.2.0`).
- PostgreSQL corre en el host, fuera de Docker.

## Producción

- Servidor `cianicore`, código en `/opt/passc`, clonado con un token fine-grained de solo lectura y posicionado en la etiqueta de la versión instalada.
- Túnel de Cloudflare (`/etc/cloudflared/config.yml`): `api-passc.neiath.com` → `http://127.0.0.1:3000`.
- No editar `docker-compose.yml` en el servidor (por ejemplo desde un panel): un archivo modificado bloquea el cambio de versión.

## Versiones y actualización automática

Versionado semántico `MAJOR.MINOR.PATCH`:

| Cambio | Comando |
| --- | --- |
| Corrección de errores | `npm version patch` |
| Función nueva compatible | `npm version minor` |
| Cambio que obliga a adaptar a quien usa la API | `npm version major` |

Flujo para publicar:

1. Con el árbol de git limpio: `npm version <tipo>` (cambia `package.json`, hace un commit y crea la etiqueta `vX.Y.Z`).
2. `git push --follow-tags`.
3. GitHub Actions (`.github/workflows/ci.yml`) corre el CI: tipos, pruebas y construcción de la imagen. Si pasa y la ejecución es de una etiqueta, crea la Release de GitHub.
4. El servidor detecta la Release y se actualiza solo.

Nunca se mueve ni se reutiliza una etiqueta publicada: si una versión sale mala, se publica otra.

En el servidor:

- `/usr/local/bin/passc-update`: copia de `deploy/update.sh`. Pregunta a GitHub cuál es la última Release (`/etc/passc-update.env` con `GITHUB_TOKEN` de solo lectura sobre Contents, permisos 600) y, si es más nueva que la instalada, hace `git checkout` de su etiqueta y `docker compose up -d --build`, y espera a que el contenedor esté `healthy`.
- `passc-update.timer`: lo ejecuta cada 5 minutos (`passc-update.service`).
- Si la versión nueva falla, vuelve a la anterior y anota la etiqueta fallida en `~/.passc-update/failed` para no reintentarla. Nunca baja de versión.
- Tras cambiar `deploy/update.sh` hay que reinstalar la copia:

```bash
cd /opt/passc && git fetch origin main
git show origin/main:deploy/update.sh | sudo tee /usr/local/bin/passc-update >/dev/null
sudo chmod 755 /usr/local/bin/passc-update
```

## Operación

```bash
journalctl -u passc-update -f                 # seguir una actualización
sudo systemctl start passc-update             # comprobar ahora, sin esperar al temporizador
systemctl list-timers passc-update.timer      # próximo ciclo
cd /opt/passc && docker compose ps            # estado (debe decir healthy)
cd /opt/passc && docker compose logs app --tail 50
git -C /opt/passc describe --tags             # versión instalada
```

Comandos manuales de compose: indica siempre la versión instalada, por ejemplo `PASSC_VERSION=1.2.0 docker compose run --rm migrate`. Sin esa variable compose usa la etiqueta `latest`, que puede ser una imagen antigua sin las migraciones nuevas (dirá "No pending migrations" aunque falten). `docker compose run --build` reconstruye la imagen.

## Notas

- Las migraciones de Prisma se aplican en cada despliegue, antes de que arranque `app`, y no se deshacen con el rollback de código: deben ser compatibles hacia atrás.
- Pendiente recomendado: copias periódicas con `pg_dump` antes de cada despliegue.