// src\plugins\error-handler.ts

import fp from 'fastify-plugin';
import type { FastifyError } from 'fastify';

const messages: Record<number, string> = {
    400: 'Solicitud inválida',
    401: 'No autorizado',
    404: 'No encontrado',
    413: 'Cuerpo demasiado grande',
    415: 'Tipo de contenido no soportado',
    429: 'Demasiadas solicitudes',
    503: 'Servicio no disponible',
};

export default fp(
    async (app) => {
        app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: messages[404] }));

        app.setErrorHandler((error: FastifyError, req, reply) => {
            const code = error.statusCode ?? 500;
            const status = (code >= 400 && code < 500) || code === 503 ? code : 500;

            if (status === 500) {
                req.log.error(error); // el detalle se queda en el log del servidor
                return reply.code(500).send({ error: 'Error interno' });
            }
            return reply.code(status).send({ error: messages[status] ?? messages[400] });
        });
    },
    { name: 'error-handler' },
);