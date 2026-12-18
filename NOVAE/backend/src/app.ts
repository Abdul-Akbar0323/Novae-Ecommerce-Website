
import { createRequire } from 'node:module';

import { limit, secure, cookieName } from './security.js';

import { register as accounts } from './modules/accounts.js';
import { register as catalogue } from './modules/catalogue.js';
import { register as cart } from './modules/cart.js';
import { register as orders } from './modules/orders.js';
import { register as support } from './modules/support.js';
import { register as administration } from './modules/administration.js';

import express from 'express';
import type { RequestHandler } from 'express';

import cookieParser from 'cookie-parser';
import { z } from 'zod';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

import { db, random, hash, fail, HttpError } from './core.js';

// Load Helmet through its CommonJS export.
const require = createRequire(import.meta.url);

const helmet = require('helmet') as (
    options?: any
) => RequestHandler;

// Initialize Express
export const app = express();

app.disable('x-powered-by');

// Security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    'https://fonts.googleapis.com'
                ],
                fontSrc: [
                    "'self'",
                    'https://fonts.gstatic.com'
                ],
                imgSrc: [
                    "'self'",
                    'data:',
                    'https://images.unsplash.com'
                ],
                connectSrc: ["'self'"],
                upgradeInsecureRequests:
                    process.env.NODE_ENV === 'production'
                        ? []
                        : null
            }
        }
    })
);

// Request logging and tracking
app.use((req, res, next) => {
    res.setHeader('X-Request-ID', randomUUID());

    const start = Date.now();

    res.on('finish', () => {
        console.log(
            JSON.stringify({
                requestId: res.getHeader('X-Request-ID'),
                method: req.method,
                path: req.originalUrl,
                status: res.statusCode,
                ms: Date.now() - start
            })
        );
    });

    next();
});

// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Database readiness check
app.get('/ready', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;

    res.json({ status: 'ready' });
});

// Request parsing
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// API router
const api = express.Router();

app.use('/api/v1', api);

// API rate limiting
api.use(
    limit(
        process.env.NODE_ENV === 'test'
            ? 10000
            : 500
    )
);

// Disable API caching
api.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

// Cookie configuration
function setCookie(
    res: any,
    value: string,
    rememberMe = true
) {
    res.cookie(cookieName, value, {
        httpOnly: true,
        secure,
        sameSite: 'lax',
        path: '/',
        ...(rememberMe
            ? { maxAge: 30 * 86400000 }
            : {})
    });
}

// Allowed frontend origins
const allowedOrigins = [
    process.env.APP_ORIGIN || 'http://localhost:5173',
    ...(process.env.ADDITIONAL_APP_ORIGINS || '')
        .split(',')
        .map(origin => origin.trim())
        .filter(Boolean)
];

// Session and CSRF protection
api.use(async (req: any, res, next) => {
    let token = req.cookies[cookieName];

    let session = token
        ? await db.session.findUnique({
            where: {
                id: hash(token)
            }
        })
        : null;

    if (!session || session.expiresAt < new Date()) {
        token = random();

        session = await db.session.create({
            data: {
                id: hash(token),
                csrf: random(),
                expiresAt: new Date(
                    Date.now() + 30 * 86400000
                )
            }
        });

        setCookie(res, token);
    }

    req.session = session;

    if (
        !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
    ) {
        const origin = req.get('origin');

        if (
            origin &&
            !allowedOrigins.includes(origin)
        ) {
            fail(
                403,
                'This website address is not allowed by the API. Set APP_ORIGIN or ADDITIONAL_APP_ORIGINS to the exact browser address.'
            );
        }

        if (req.get('x-csrf-token') !== session.csrf) {
            res.status(403).json({
                code: 'SESSION_EXPIRED',
                error: 'Refresh your session and try again'
            });

            return;
        }
    }

    next();
});

// Customer authentication middleware
const auth = async (
    req: any,
    _res: any,
    next: any
) => {
    if (!req.session.userId) {
        fail(401, 'Please sign in');
    }

    req.user = await db.user.findUnique({
        where: {
            id: req.session.userId
        }
    });

    if (!req.user) {
        fail(401, 'Please sign in');
    }

    next();
};

// Administrator authorization middleware
const admin = async (
    req: any,
    res: any,
    next: any
) => {
    await auth(req, res, () => {
        if (req.user.role !== 'ADMIN') {
            fail(403, 'Administrator access required');
        }

        next();
    });
};

// Register application modules
accounts(api, auth, admin, setCookie);
catalogue(api, auth, admin, setCookie);
cart(api, auth, admin, setCookie);
orders(api, auth, admin, setCookie);
support(api, auth, admin, setCookie);
administration(api, auth, admin, setCookie);

// API fallback
api.use((_req, _res) => {
    fail(404, 'API endpoint not found');
});

// Uploaded images
app.use(
    '/images/uploads',
    express.static(
        path.resolve(
            process.env.UPLOAD_DIR || 'uploads'
        ),
        {
            dotfiles: 'deny',
            setHeaders: res => {
                res.setHeader(
                    'X-Content-Type-Options',
                    'nosniff'
                );
            }
        }
    )
);

// Existing local frontend static serving
app.use(
    express.static(
        path.resolve(
            process.env.FRONTEND_DIST || '../frontend/dist'
        )
    )
);

// Frontend route fallback
app.get('/{*splat}', (_req, res) => {
    res.sendFile(
        path.resolve(
            process.env.FRONTEND_DIST || '../frontend/dist',
            'index.html'
        )
    );
});

// Global error handler with detailed logging
app.use(
    (
        err: any,
        _req: any,
        res: any,
        _next: any
    ) => {
        const requestId = res.getHeader('X-Request-ID');

        // Log actual error in Vercel Runtime Logs
        console.error('[NOVAE API ERROR]', {
            requestId,
            name: err?.name,
            message: err?.message,
            code: err?.code,
            meta: err?.meta,
            stack: err?.stack
        });

        if (err instanceof z.ZodError) {
            return res.status(400).json({
                error: err.issues
                    .map(
                        issue =>
                            `${issue.path.join('.')}: ${issue.message}`
                    )
                    .join('; ')
            });
        }

        const status =
            err instanceof HttpError
                ? err.status
                : err?.code === 'P2002'
                    ? 409
                    : err?.code === 'P2025'
                        ? 404
                        : 500;

        res.status(status).json({
            error:
                status === 500
                    ? 'An internal error occurred. Please retry.'
                    : err instanceof HttpError
                        ? err.message
                        : 'Resource conflict or not found',

            requestId
        });
    }
);

// Export for Vercel and local development
export default app;
