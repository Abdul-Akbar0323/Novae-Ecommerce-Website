import { limit, secure, cookieName } from '../security.js';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import path from 'node:path';
import { unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { put, del } from '@vercel/blob';

import {
    db,
    random,
    hash,
    passwordHash,
    passwordMatches,
    fail,
    HttpError,
    transaction,
    addressSchema,
    checkoutSchema,
    config,
    productInclude,
    productView,
    discountedPriceCents,
    orderInclude,
    orderView,
    cartFor,
    cartView,
    quote
} from '../core.js';

export function register(
    api: express.Router,
    auth: express.RequestHandler,
    admin: express.RequestHandler,
    setCookie: (res: any, value: string) => void
) {
    api.use('/admin', admin);

    const audit = (tx: any, req: any, action: string, target: string) =>
        tx.audit.create({
            data: {
                actorId: req.user.id,
                action,
                target
            }
        });

    // Existing local image URL pattern.
    const uploadedImagePattern =
        /^\/images\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|jpg|webp))$/i;

    // Vercel Blob image URL pattern.
    const blobImagePattern =
        /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\/[0-9a-f-]+\.(?:png|jpg|webp)$/i;

    const collectStrings = (value: any, strings: Set<string>) => {
        if (typeof value === 'string') {
            strings.add(value);
        } else if (Array.isArray(value)) {
            for (const item of value) {
                collectStrings(item, strings);
            }
        } else if (value && typeof value === 'object') {
            for (const item of Object.values(value)) {
                collectStrings(item, strings);
            }
        }
    };

    // Delete uploaded images only when they are no longer referenced.
    const removeUnusedUploadedImages = async (candidates: string[]) => {
        const uploads = Array.from(
            new Set(
                candidates.filter(
                    url =>
                        uploadedImagePattern.test(url) ||
                        blobImagePattern.test(url)
                )
            )
        );

        if (!uploads.length) return;

        const [
            products,
            categories,
            collections,
            productImages,
            siteContents,
            orderItems
        ] = await Promise.all([
            db.product.findMany({ select: { data: true } }),
            db.category.findMany({ select: { image: true, images: true } }),
            db.collection.findMany({ select: { image: true, images: true } }),
            db.productImage.findMany({ select: { url: true } }),
            db.siteContent.findMany({ select: { data: true } }),
            db.orderItem.findMany({ select: { image: true } })
        ]);

        const references = new Set<string>();

        for (const value of [
            ...products,
            ...categories,
            ...collections,
            ...productImages,
            ...siteContents,
            ...orderItems
        ]) {
            collectStrings(value, references);
        }

        const dir = path.resolve(process.env.UPLOAD_DIR || 'uploads');

        for (const url of uploads) {
            if (references.has(url)) continue;

            // Remove legacy local image.
            if (uploadedImagePattern.test(url)) {
                const [, filename] = uploadedImagePattern.exec(url)!;

                try {
                    await unlink(path.join(dir, filename));
                } catch (error) {
                    if (
                        (error as NodeJS.ErrnoException).code !== 'ENOENT'
                    ) {
                        throw error;
                    }
                }

                continue;
            }

            // Remove unused Vercel Blob image.
            if (blobImagePattern.test(url)) {
                await del(url);
            }
        }
    };

    // ---------------------------------------------------------
    // IMAGE UPLOAD - VERCEL BLOB
    // ---------------------------------------------------------

    api.post(
        '/admin/uploads',
        express.raw({
            type: ['image/png', 'image/jpeg', 'image/webp'],
            limit: '5mb'
        }),
        async (req: any, res) => {
            const b = req.body;

            if (!Buffer.isBuffer(b)) {
                fail(400, 'Upload a PNG, JPEG or WebP file');
            }

            let ext = '';

            // Validate PNG.
            if (
                b.length > 24 &&
                b.subarray(0, 8).equals(
                    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
                ) &&
                b.toString('ascii', 12, 16) === 'IHDR' &&
                b.readUInt32BE(16) > 0 &&
                b.readUInt32BE(20) > 0
            ) {
                ext = 'png';
            }

            // Validate JPEG.
            else if (
                b.length > 12 &&
                b[0] === 255 &&
                b[1] === 216 &&
                b[2] === 255 &&
                b[b.length - 2] === 255 &&
                b[b.length - 1] === 217
            ) {
                ext = 'jpg';
            }

            // Validate WebP.
            else if (
                b.length > 16 &&
                b.toString('ascii', 0, 4) === 'RIFF' &&
                b.toString('ascii', 8, 12) === 'WEBP' &&
                b.readUInt32LE(4) + 8 === b.length
            ) {
                ext = 'webp';
            }

            if (!ext) {
                fail(400, 'Image content does not match a supported file type');
            }

            const name = `${randomUUID()}.${ext}`;

            const contentType =
                ext === 'png'
                    ? 'image/png'
                    : ext === 'jpg'
                        ? 'image/jpeg'
                        : 'image/webp';

            // Upload image to Vercel Blob.
            const blob = await put(`uploads/${name}`, b, {
                access: 'public',
                contentType,
                addRandomSuffix: false
            });

            await audit(db, req, 'image.upload', name);

            res.json({
                url: blob.url
            });
        }
    );

    // ---------------------------------------------------------
    // ADMIN DASHBOARD
    // ---------------------------------------------------------

    api.get('/admin/dashboard', async (_req, res) => {
        const [
            orders,
            customers,
            totalRevenue,
            pendingOrders,
            completedOrders,
            cancelledOrders,
            lowStockProducts,
            refunds
        ] = await Promise.all([
            db.order.count(),
            db.user.count({ where: { role: 'CUSTOMER' } }),
            db.order.aggregate({
                where: {
                    status: { not: 'cancelled' },
                    paymentStatus: { in: ['paid', 'refunded'] }
                },
                _sum: { total: true }
            }),
            db.order.count({
                where: {
                    status: {
                        in: ['placed', 'confirmed', 'processing']
                    }
                }
            }),
            db.order.count({ where: { status: 'delivered' } }),
            db.order.count({ where: { status: 'cancelled' } }),
            db.variant.groupBy({
                by: ['productId'],
                _sum: { stock: true },
                where: { active: true }
            }).then(rows =>
                rows.filter(row => (row._sum.stock ?? 0) <= 5).length
            ),
            db.refund.aggregate({
                where: { status: 'completed' },
                _sum: { amount: true }
            })
        ]);

        const bestSellingRows = await db.$queryRaw<
            Array<{ productId: string; quantity: number }>
        >`
            SELECT
                "productId" AS "productId",
                SUM(quantity)::int AS quantity
            FROM "OrderItem"
            GROUP BY "productId"
            ORDER BY quantity DESC
            LIMIT 5
        `;

        const bestSellingProducts = bestSellingRows.length
            ? await Promise.all(
                bestSellingRows.map(async row => {
                    const product = await db.product.findUnique({
                        where: { id: row.productId },
                        select: { name: true }
                    });

                    return {
                        productId: row.productId,
                        name: product?.name ?? 'Unknown product',
                        quantity: row.quantity
                    };
                })
            )
            : [];

        const recentOrders = await db.order.findMany({
            include: {
                user: { select: { name: true, email: true } },
                items: { take: 5 }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        const recentCustomers = await db.user.findMany({
            where: { role: 'CUSTOMER' },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        const monthlySales = await db.$queryRaw<
            Array<{ month: string; sales: number; orders: number }>
        >`
            SELECT
                TO_CHAR("createdAt", 'YYYY-MM') AS "month",
                SUM("total")::int AS sales,
                COUNT(*)::int AS orders
            FROM "Order"
            WHERE "createdAt" >= NOW() - INTERVAL '12 months'
            GROUP BY TO_CHAR("createdAt", 'YYYY-MM')
            ORDER BY "month" ASC
        `;

        const yearlySales = await db.$queryRaw<
            Array<{ year: number; sales: number; orders: number }>
        >`
            SELECT
                EXTRACT(YEAR FROM "createdAt")::int AS year,
                SUM("total")::int AS sales,
                COUNT(*)::int AS orders
            FROM "Order"
            GROUP BY EXTRACT(YEAR FROM "createdAt")
            ORDER BY year DESC
            LIMIT 5
        `;

        const thisMonth = await db.$queryRaw<Array<{ total: number }>>`
            SELECT COALESCE(SUM("total"),0)::int AS total
            FROM "Order"
            WHERE "createdAt" >= date_trunc('month', NOW())
        `;

        const previousMonth = await db.$queryRaw<Array<{ total: number }>>`
            SELECT COALESCE(SUM("total"),0)::int AS total
            FROM "Order"
            WHERE "createdAt" >= date_trunc('month', NOW() - INTERVAL '1 month')
            AND "createdAt" < date_trunc('month', NOW())
        `;

        const currentMonthTotal = thisMonth[0]?.total ?? 0;
        const previousMonthTotal = previousMonth[0]?.total ?? 0;

        const delta =
            previousMonthTotal === 0
                ? 0
                : Math.round(
                    ((currentMonthTotal - previousMonthTotal) /
                        previousMonthTotal) *
                    100
                );

        const dashboard = {
            orders,
            customers,
            collectedRevenue:
                (totalRevenue._sum.total || 0) -
                (refunds._sum.amount || 0),
            pending: pendingOrders,
            totalRevenue: totalRevenue._sum.total || 0,
            totalOrders: orders,
            totalProducts: await db.product.count(),
            totalCustomers: customers,
            pendingOrders,
            completedOrders,
            cancelledOrders,
            lowStockProducts,
            bestSellingProducts,

            recentOrders: recentOrders.map(order => ({
                id: order.id,
                orderNumber: order.orderNumber,
                status: order.status,
                total: order.total,
                createdAt: order.createdAt,
                customer: order.user?.name ?? 'Guest',
                items: order.items.map(item => ({
                    name: item.name,
                    quantity: item.quantity,
                    color: item.color,
                    size: item.size
                }))
            })),

            recentCustomers,
            monthlySales,
            yearlySales,

            salesPerformance: {
                currentMonth: currentMonthTotal,
                previousMonth: previousMonthTotal,
                deltaPercent: delta
            },

            revenueAnalytics: monthlySales.map(entry => ({
                label: entry.month,
                total: entry.sales
            }))
        };

        res.json(dashboard);
    });

    // ---------------------------------------------------------
    // ORDERS
    // ---------------------------------------------------------

    api.get('/admin/orders', async (req, res) => {
        const q = String(req.query.q || '');
        const status = String(req.query.status || '');

        res.json(
            (
                await db.order.findMany({
                    where: {
                        orderNumber: {
                            contains: q,
                            mode: 'insensitive'
                        },
                        ...(status ? { status } : {})
                    },
                    include: orderInclude,
                    orderBy: { createdAt: 'desc' },
                    take: 100
                })
            ).map(orderView)
        );
    });

    api.patch('/admin/orders/:id', async (req: any, res) => {
        const input = z.object({
            status: z.enum([
                'confirmed',
                'shipped',
                'delivered',
                'cancelled'
            ]).optional(),
            tracking: z.string().max(200).optional(),
            collectPayment: z.boolean().optional()
        }).strict().parse(req.body);

        await transaction(async tx => {
            const o = await tx.order.findUnique({
                where: { id: req.params.id },
                include: { items: true }
            });

            if (!o) fail(404, 'Order not found');

            const transitions: Record<string, string[]> = {
                placed: ['confirmed', 'cancelled'],
                confirmed: ['shipped', 'cancelled'],
                shipped: ['delivered'],
                delivered: [],
                cancelled: []
            };

            if (
                input.status &&
                input.status !== o.status &&
                !transitions[o.status]?.includes(input.status)
            ) {
                fail(409, 'Invalid order status transition');
            }

            if (input.status === 'cancelled' && o.status !== 'cancelled') {
                if (o.paymentStatus !== 'unpaid') {
                    fail(
                        409,
                        'Paid orders require a confirmed refund workflow'
                    );
                }

                for (const l of o.items) {
                    await tx.variant.update({
                        where: { id: l.variantId },
                        data: { stock: { increment: l.quantity } }
                    });

                    await tx.stockMovement.create({
                        data: {
                            variantId: l.variantId,
                            delta: l.quantity,
                            reason: 'Order cancelled',
                            reference: o.id
                        }
                    });
                }
            }

            const status = input.status || o.status;

            if (input.collectPayment && status !== 'delivered') {
                fail(409, 'Record COD collection only after delivery');
            }

            await tx.order.update({
                where: { id: o.id },
                data: {
                    status,
                    tracking: input.tracking,
                    paymentStatus: input.collectPayment
                        ? 'paid'
                        : o.paymentStatus,
                    fulfillment:
                        status === 'shipped'
                            ? 'shipped'
                            : status === 'delivered'
                                ? 'delivered'
                                : status === 'cancelled'
                                    ? 'cancelled'
                                    : o.fulfillment
                }
            });

            if (input.collectPayment) {
                await tx.paymentAttempt.updateMany({
                    where: {
                        orderId: o.id,
                        provider: 'cod'
                    },
                    data: { status: 'paid' }
                });
            }

            if (
                status !== o.status ||
                input.tracking !== undefined ||
                input.collectPayment
            ) {
                await tx.orderHistory.create({
                    data: {
                        orderId: o.id,
                        status,
                        note: input.collectPayment
                            ? 'COD collection recorded by administrator'
                            : input.tracking
                                ? `Tracking: ${input.tracking}`
                                : `Order ${status}`
                    }
                });
            }

            await audit(tx, req, 'order.update', o.id);
        });

        res.json({ ok: true });
    });

    api.post('/admin/orders/:id/refunds', async (req: any, res) => {
        const input = z.object({
            amount: z.number().int().min(1)
        }).strict().parse(req.body);

        await transaction(async tx => {
            const o = await tx.order.findUnique({
                where: { id: req.params.id },
                include: { refunds: true }
            });

            if (!o || o.paymentStatus !== 'paid') {
                fail(409, 'Only collected payments can be refunded');
            }

            const allocated = o.refunds
                .filter(r => r.status !== 'failed')
                .reduce((sum, r) => sum + r.amount, 0);

            if (allocated + input.amount > o.total) {
                fail(409, 'Refund exceeds remaining payment');
            }

            await tx.refund.create({
                data: {
                    orderId: o.id,
                    amount: input.amount
                }
            });

            await audit(tx, req, 'refund.request', o.id);
        });

        res.json({ ok: true });
    });

    api.patch('/admin/refunds/:id', async (req: any, res) => {
        const input = z.object({
            status: z.enum(['pending', 'failed', 'completed']),
            reference: z.string().trim().min(5).max(200)
        }).strict().parse(req.body);

        await transaction(async tx => {
            const refund = await tx.refund.findUnique({
                where: { id: req.params.id },
                include: { order: true }
            });

            if (!refund) fail(404, 'Refund not found');

            const allowed: Record<string, string[]> = {
                requested: ['pending', 'failed'],
                pending: ['completed', 'failed'],
                failed: [],
                completed: []
            };

            if (!allowed[refund.status].includes(input.status)) {
                fail(409, 'Invalid refund transition');
            }

            if (refund.order.paymentMethod !== 'cod') {
                fail(409, 'Online provider confirmation is required');
            }

            await tx.refund.update({
                where: { id: refund.id },
                data: input
            });

            const total = await tx.refund.aggregate({
                where: {
                    orderId: refund.orderId,
                    status: 'completed'
                },
                _sum: { amount: true }
            });

            if (total._sum.amount === refund.order.total) {
                await tx.order.update({
                    where: { id: refund.orderId },
                    data: { paymentStatus: 'refunded' }
                });
            }

            await tx.orderHistory.create({
                data: {
                    orderId: refund.orderId,
                    status: refund.order.status,
                    note: `Cash refund ${input.status}: ${refund.amount} cents. Reference: ${input.reference}`
                }
            });

            await audit(
                tx,
                req,
                `refund.${input.status}`,
                refund.id
            );
        });

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // PRODUCTS
    // ---------------------------------------------------------

    api.delete('/admin/products/:id', async (req: any, res) => {
        await transaction(async tx => {
            await tx.product.update({
                where: { id: req.params.id },
                data: { active: false }
            });

            await audit(tx, req, 'product.archive', req.params.id);
        });

        res.json({ ok: true });
    });

    api.delete('/admin/products/:id/permanent', async (req: any, res) => {
        const previousImages = (
            await db.productImage.findMany({
                where: { productId: req.params.id },
                select: { url: true }
            })
        ).map(image => image.url);

        await transaction(async tx => {
            const product = await tx.product.findUnique({
                where: { id: req.params.id },
                select: { id: true }
            });

            if (!product) fail(404, 'Product not found');

            if (
                await tx.orderItem.count({
                    where: { productId: product.id }
                })
            ) {
                fail(
                    409,
                    'Products with order history cannot be permanently deleted. Archive this product instead.'
                );
            }

            const variants = await tx.variant.findMany({
                where: { productId: product.id },
                select: { id: true }
            });

            const variantIds = variants.map((variant: any) => variant.id);

            await tx.cartItem.deleteMany({
                where: { variantId: { in: variantIds } }
            });

            await tx.stockMovement.deleteMany({
                where: { variantId: { in: variantIds } }
            });

            await tx.review.deleteMany({
                where: { productId: product.id }
            });

            await tx.variant.deleteMany({
                where: { productId: product.id }
            });

            await tx.product.delete({
                where: { id: product.id }
            });

            await audit(tx, req, 'product.delete', product.id);
        });

        await removeUnusedUploadedImages(previousImages);

        res.json({ ok: true });
    });

    api.get('/admin/products', async (req, res) => {
        const q = String(req.query.q || '').trim();
        const active = String(req.query.active || '');
        const sort = String(req.query.sort || 'name');

        const where: any = {};

        if (q) {
            where.OR = [
                { name: { contains: q, mode: 'insensitive' } },
                { slug: { contains: q, mode: 'insensitive' } }
            ];
        }

        if (active === 'active') where.active = true;
        if (active === 'inactive') where.active = false;

        let orderBy: any = { name: 'asc' };

        if (sort === 'price-low') orderBy = { price: 'asc' };
        else if (sort === 'price-high') orderBy = { price: 'desc' };
        else if (sort === 'newest') orderBy = { createdAt: 'desc' };
        else if (sort === 'stock') orderBy = { variants: { _count: 'desc' } };

        res.json(
            (
                await db.product.findMany({
                    where,
                    include: productInclude,
                    orderBy,
                    take: 200
                })
            ).map(p => ({
                ...productView(p),
                active: p.active,
                priceCents: p.price,
                stock: p.variants.reduce(
                    (sum: any, v: any) => sum + v.stock,
                    0
                )
            }))
        );
    });

    // ---------------------------------------------------------
    // IMAGE URL VALIDATION
    // ---------------------------------------------------------

    const imageUrl = z.string()
        .max(2048)
        .refine(
            v =>
                /^\/images\/(?:[a-zA-Z0-9/_\-.]|%20)+$/.test(v) ||
                /^https:\/\//.test(v),
            'Use an /images path or HTTPS URL'
        );

    const optionalSiteImage = z.union([
        imageUrl,
        z.literal('')
    ]);

    const siteText = z.string().max(5000);

    // ---------------------------------------------------------
    // SITE CONTENT SCHEMA
    // ---------------------------------------------------------

    const siteContentSchema = z.object({
        brandName: z.string().min(1).max(100),

        navigation: z.object({
            shop: siteText,
            offers: siteText,
            about: siteText,
            search: siteText,
            cart: siteText
        }).strict(),

        footer: z.object({
            copyright: siteText,
            tagline: siteText
        }).strict(),

        home: z.object({
            heroSlides: z.array(
                z.object({
                    image: optionalSiteImage,
                    eyebrow: siteText,
                    headline: siteText,
                    action: siteText,
                    category: siteText
                }).strict()
            ).min(1).max(10),

            marquee: z.array(siteText).max(30),

            topPicks: z.array(
                z.object({
                    image: optionalSiteImage,
                    title: siteText,
                    description: siteText,
                    buttonLabel: siteText,
                    enabled: z.boolean(),
                    destinationType: z.enum(['product', 'collection']),
                    productId: z.string().max(180),
                    collectionId: z.string().max(180)
                }).strict()
            ).min(1).max(10),

            categoriesEyebrow: siteText,
            categoriesTitle: siteText,
            categoriesAction: siteText,
            arrivalsEyebrow: siteText,
            arrivalsTitle: siteText,
            productsTitle: siteText,
            saleEyebrow: siteText,
            saleTitle: siteText,
            saleAction: siteText,
            newsletterEyebrow: siteText,
            newsletterTitle: siteText,
            newsletterDescription: siteText,
            newsletterDisclaimer: siteText
        }).strict(),

        about: z.object({
            heroImage: optionalSiteImage,
            heroEyebrow: siteText,
            heroTitle: siteText,
            philosophyTitle: siteText,
            philosophyBody: siteText,
            valuesTitle: siteText,
            values: z.array(
                z.object({
                    title: siteText,
                    description: siteText
                }).strict()
            ).max(12),
            stats: z.array(
                z.object({
                    value: siteText,
                    label: siteText
                }).strict()
            ).max(12),
            sustainabilityTitle: siteText,
            sustainabilityBody: siteText,
            sustainabilityAction: siteText
        }).strict(),

        faq: z.object({
            title: siteText,
            subtitle: siteText,
            categories: z.array(
                z.object({
                    title: siteText,
                    questions: z.array(
                        z.object({
                            question: siteText,
                            answer: siteText
                        }).strict()
                    ).max(50)
                }).strict()
            ).max(30)
        }).strict(),

        offers: z.object({
            eyebrow: siteText,
            title: siteText,
            description: siteText,
            productsTitle: siteText
        }).strict(),

        pages: z.object({
            shop: z.object({
                eyebrow: siteText,
                allProductsTitle: siteText,
                emptyTitle: siteText,
                emptyAction: siteText,
                searchPlaceholder: siteText
            }).strict(),

            cart: z.object({
                title: siteText,
                emptyTitle: siteText,
                emptyDescription: siteText,
                recommendedTitle: siteText
            }).strict(),

            checkout: z.object({
                emptyTitle: siteText,
                emptyDescription: siteText,
                steps: z.array(siteText).min(1).max(10),
                contactTitle: siteText,
                shippingTitle: siteText,
                paymentTitle: siteText,
                reviewTitle: siteText,
                summaryTitle: siteText
            }).strict(),

            account: z.object({
                title: siteText
            }).strict(),

            wishlist: z.object({
                title: siteText,
                emptyTitle: siteText,
                emptyDescription: siteText
            }).strict(),

            order: z.object({
                title: siteText,
                continueShopping: siteText,
                account: siteText
            }).strict(),

            product: z.object({
                notFound: siteText,
                backToShop: siteText,
                detailsTitle: siteText,
                shippingTitle: siteText,
                specificationsTitle: siteText
            }).strict()
        }).strict(),

        contact: z.object({
            title: siteText,
            subtitle: siteText,
            primaryEmail: z.string().email().max(254),
            supportEmail: z.string().email().max(254),
            phone: siteText,
            address: siteText,
            hours: siteText
        }).strict()
    }).strict();

    // ---------------------------------------------------------
    // SITE CONTENT
    // ---------------------------------------------------------

    api.get('/site-content', async (_req, res) => {
        const saved = await db.siteContent.findUnique({
            where: { id: 'storefront' }
        });

        res.json(saved?.data ?? null);
    });

    api.get('/admin/site-content', async (_req, res) => {
        const saved = await db.siteContent.findUnique({
            where: { id: 'storefront' }
        });

        res.json(saved?.data ?? null);
    });

    api.put('/admin/site-content', async (req: any, res) => {
        const content = siteContentSchema.parse(req.body);

        const activeSlides = content.home.topPicks.filter(
            slide => slide.enabled
        );

        const previous = await db.siteContent.findUnique({
            where: { id: 'storefront' },
            select: { data: true }
        });

        await transaction(async tx => {
            for (const slide of activeSlides) {
                if (slide.destinationType === 'product') {
                    const product = slide.productId
                        ? await tx.product.findFirst({
                            where: {
                                id: slide.productId,
                                active: true
                            },
                            select: { id: true }
                        })
                        : null;

                    if (!product) {
                        fail(
                            400,
                            'Every enabled product slide must select an active product.'
                        );
                    }
                } else {
                    const collection = slide.collectionId
                        ? await tx.collection.findUnique({
                            where: { id: slide.collectionId },
                            select: { id: true }
                        })
                        : null;

                    if (!collection) {
                        fail(
                            400,
                            'Every enabled collection slide must select an existing collection.'
                        );
                    }
                }
            }

            await tx.siteContent.upsert({
                where: { id: 'storefront' },
                create: {
                    id: 'storefront',
                    data: content
                },
                update: {
                    data: content
                }
            });

            await audit(tx, req, 'site-content.save', 'storefront');
        });

        if (previous) {
            await removeUnusedUploadedImages(
                (() => {
                    const strings = new Set<string>();
                    collectStrings(previous.data, strings);
                    return [...strings];
                })()
            );
        }

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // PRODUCT INPUT SCHEMA
    // ---------------------------------------------------------

    const productInput = z.object({
        id: z.string().regex(/^[a-zA-Z0-9_-]+$/).max(80),
        sku: z.string().trim().min(1).max(80),
        name: z.string().trim().min(2).max(150),
        slug: z.string().regex(/^[a-z0-9-]+$/).max(180),
        category: z.string().max(80).nullable().transform(
            value => value ?? ''
        ).default(''),
        collection: z.array(z.string()).max(20),
        priceCents: z.number().int().min(1).max(100000000),
        stock: z.number().int().min(0).max(1000000),
        active: z.boolean(),
        description: z.string().max(10000),
        shortDescription: z.string().max(500),
        images: z.array(imageUrl).min(1).max(12),
        colors: z.array(
            z.object({
                name: z.string().max(80),
                hex: z.string().regex(/^#[0-9a-fA-F]{6}$/)
            })
        ).max(30),
        sizes: z.array(z.string().max(40)).max(30),
        specifications: z.array(
            z.object({
                label: z.string().max(100),
                value: z.string().max(500)
            })
        ).max(50),
        whatsIncluded: z.array(z.string().max(500)).max(50),
        featured: z.boolean(),
        bestseller: z.boolean(),
        newArrival: z.boolean(),
        onSale: z.boolean(),
        originalPrice: z.number().nonnegative().nullable(),
        discount: z.number().min(0).max(100).nullable()
    }).strict();

    // ---------------------------------------------------------
    // SAVE PRODUCT
    // ---------------------------------------------------------

    const saveProduct = async (req: any, res: any) => {
        const p = productInput.parse(req.body);

        const creating = req.method === 'POST';

        if (!creating && p.id !== req.params.id) {
            fail(400, 'ID mismatch');
        }

        const previousImages = creating
            ? []
            : (
                await db.productImage.findMany({
                    where: { productId: p.id },
                    select: { url: true }
                })
            ).map(image => image.url);

        await transaction(async tx => {
            if (
                creating &&
                await tx.product.findUnique({
                    where: { id: p.id },
                    select: { id: true }
                })
            ) {
                fail(409, 'Product ID already exists');
            }

            if (
                p.category &&
                !await tx.category.findUnique({
                    where: { id: p.category },
                    select: { id: true }
                })
            ) {
                fail(400, 'Select an existing product category');
            }

            const collections = await tx.collection.findMany({
                where: { id: { in: p.collection } },
                select: { id: true }
            });

            if (collections.length !== new Set(p.collection).size) {
                fail(400, 'Select existing product collections');
            }

            const discount =
                p.discount && p.discount > 0
                    ? p.discount
                    : null;

            const originalPrice = discount
                ? p.priceCents / 100
                : null;

            const productData = {
                id: p.id,
                name: p.name,
                slug: p.slug,
                categoryId: p.category || null,
                price: discountedPriceCents(
                    p.priceCents,
                    discount
                ),
                active: p.active,
                data: {
                    ...p,
                    category: p.category || null,
                    originalPrice,
                    discount
                }
            };

            if (creating) {
                await tx.product.create({
                    data: productData
                });
            } else {
                await tx.product.upsert({
                    where: { id: p.id },
                    create: productData,
                    update: {
                        name: p.name,
                        slug: p.slug,
                        categoryId: p.category || null,
                        price: productData.price,
                        active: p.active,
                        data: productData.data
                    }
                });
            }

            await tx.productImage.deleteMany({
                where: { productId: p.id }
            });

            await tx.productImage.createMany({
                data: p.images.map((url, position) => ({
                    productId: p.id,
                    url,
                    position
                }))
            });

            await tx.productCollection.deleteMany({
                where: { productId: p.id }
            });

            if (p.collection.length) {
                await tx.productCollection.createMany({
                    data: p.collection.map(collectionId => ({
                        productId: p.id,
                        collectionId
                    }))
                });
            }

            const variants = (
                p.colors.length || p.sizes.length
            )
                ? p.colors.length && p.sizes.length
                    ? p.colors.flatMap(color =>
                        p.sizes.map(size => ({
                            color: color.name,
                            size,
                            sku: `${p.sku}-${color.name}-${size}`
                                .replace(/[^a-zA-Z0-9_-]/g, '')
                                .slice(0, 100)
                        }))
                    )
                    : p.colors.length
                        ? p.colors.map(color => ({
                            color: color.name,
                            size: '',
                            sku: `${p.sku}-${color.name}`
                                .replace(/[^a-zA-Z0-9_-]/g, '')
                                .slice(0, 100)
                        }))
                        : p.sizes.map(size => ({
                            color: '',
                            size,
                            sku: `${p.sku}-${size}`
                                .replace(/[^a-zA-Z0-9_-]/g, '')
                                .slice(0, 100)
                        }))
                : [{
                    color: '',
                    size: '',
                    sku: p.sku
                }];

            const existing = await tx.variant.findMany({
                where: { productId: p.id }
            });

            const wanted = new Set(
                variants.map(
                    variant => `${variant.color}\u0000${variant.size}`
                )
            );

            for (const variant of existing) {
                if (
                    !wanted.has(
                        `${variant.color}\u0000${variant.size}`
                    )
                ) {
                    await tx.variant.update({
                        where: { id: variant.id },
                        data: { active: false }
                    });
                }
            }

            for (let index = 0; index < variants.length; index++) {
                const variant = variants[index];

                const current = existing.find(
                    item =>
                        item.color === variant.color &&
                        item.size === variant.size
                );

                const stock =
                    Math.floor(p.stock / variants.length) +
                    (index < p.stock % variants.length ? 1 : 0);

                if (current) {
                    await tx.variant.update({
                        where: { id: current.id },
                        data: {
                            ...(
                                !p.colors.length && !p.sizes.length
                                    ? { sku: p.sku }
                                    : {}
                            ),
                            active: true,
                            stock
                        }
                    });

                    if (current.stock !== stock) {
                        await tx.stockMovement.create({
                            data: {
                                variantId: current.id,
                                delta: stock - current.stock,
                                reason: 'Product stock updated by administrator',
                                reference: p.id
                            }
                        });
                    }
                } else {
                    const created = await tx.variant.create({
                        data: {
                            ...variant,
                            id: randomUUID(),
                            productId: p.id,
                            stock,
                            active: true
                        }
                    });

                    if (stock) {
                        await tx.stockMovement.create({
                            data: {
                                variantId: created.id,
                                delta: stock,
                                reason: 'Initial product stock',
                                reference: p.id
                            }
                        });
                    }
                }
            }

            await audit(
                tx,
                req,
                creating ? 'product.create' : 'product.save',
                p.id
            );
        });

        await removeUnusedUploadedImages(previousImages);

        res.json({ ok: true });
    };

    api.post('/admin/products', saveProduct);
    api.put('/admin/products/:id', saveProduct);

    // ---------------------------------------------------------
    // VARIANTS
    // ---------------------------------------------------------

    api.post('/admin/variants', async (req: any, res) => {
        const input = z.object({
            productId: z.string(),
            color: z.string().max(80).default(''),
            size: z.string().max(40).default(''),
            sku: z.string().min(1).max(100)
        }).strict().parse(req.body);

        await transaction(async tx => {
            const p = await tx.product.findUnique({
                where: { id: input.productId }
            });

            if (!p) fail(404, 'Product not found');

            const d = p.data as any;

            if (
                input.color &&
                !d.colors.some((x: any) => x.name === input.color) ||
                input.size &&
                !d.sizes.includes(input.size)
            ) {
                fail(
                    400,
                    'Variant options must be present on the product'
                );
            }

            const v = await tx.variant.create({
                data: {
                    ...input,
                    id: randomUUID(),
                    stock: 0
                }
            });

            await audit(tx, req, 'variant.create', v.id);
        });

        res.json({ ok: true });
    });

    api.patch('/admin/variants/:id', async (req: any, res) => {
        const { active } = z.object({
            active: z.boolean()
        }).strict().parse(req.body);

        await transaction(async tx => {
            await tx.variant.update({
                where: { id: req.params.id },
                data: { active }
            });

            await audit(tx, req, 'variant.active', req.params.id);
        });

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // INVENTORY
    // ---------------------------------------------------------

    api.post('/admin/inventory', async (req: any, res) => {
        const input = z.object({
            variantId: z.string(),
            delta: z.number().int().min(-1000000).max(1000000),
            reason: z.string().trim().min(5).max(200)
        }).strict().parse(req.body);

        await transaction(async tx => {
            const n = await tx.variant.updateMany({
                where: {
                    id: input.variantId,
                    ...(input.delta < 0
                        ? { stock: { gte: -input.delta } }
                        : {})
                },
                data: {
                    stock: { increment: input.delta }
                }
            });

            if (!n.count) {
                fail(409, 'Invalid variant or negative resulting stock');
            }

            await tx.stockMovement.create({
                data: input
            });

            await audit(tx, req, 'inventory.adjust', input.variantId);
        });

        res.json({ ok: true });
    });

    api.get('/admin/inventory', async (req, res) => {
        res.json(
            await db.stockMovement.findMany({
                where: req.query.variantId
                    ? { variantId: String(req.query.variantId) }
                    : {},
                orderBy: { createdAt: 'desc' },
                take: 200
            })
        );
    });

    // ---------------------------------------------------------
    // CATEGORIES AND COLLECTIONS
    // ---------------------------------------------------------

    for (const kind of ['categories', 'collections'] as const) {
        const model = kind === 'categories'
            ? 'category'
            : 'collection';

        const imageSchema = kind === 'categories'
            ? optionalSiteImage
            : imageUrl;

        api.get(`/admin/${kind}`, async (_q, res) => {
            res.json(await (db[model] as any).findMany());
        });

        api.put(`/admin/${kind}/:id`, async (req: any, res) => {
            const data = z.object({
                id: z.string().regex(/^[a-z0-9-]+$/),
                name: z.string().min(2).max(100),
                description: z.string().max(1000),
                image: imageSchema,
                images: z.array(imageUrl).max(30)
            }).strict().parse(req.body);

            if (data.id !== req.params.id) {
                fail(400, 'ID mismatch');
            }

            const previous = await (db[model] as any).findUnique({
                where: { id: data.id }
            });

            await transaction(async tx => {
                await (tx[model] as any).upsert({
                    where: { id: data.id },
                    create: data,
                    update: data
                });

                await audit(
                    tx,
                    req,
                    `${model}.save`,
                    data.id
                );
            });

            if (previous) {
                await removeUnusedUploadedImages([
                    previous.image,
                    ...previous.images
                ]);
            }

            res.json({ ok: true });
        });

        api.delete(`/admin/${kind}/:id`, async (req: any, res) => {
            const previous = await (db[model] as any).findUnique({
                where: { id: req.params.id }
            });

            await transaction(async tx => {
                if (model === 'category') {
                    await tx.product.updateMany({
                        where: { categoryId: req.params.id },
                        data: { categoryId: null }
                    });
                }

                await (tx[model] as any).delete({
                    where: { id: req.params.id }
                });

                await audit(
                    tx,
                    req,
                    `${model}.delete`,
                    req.params.id
                );
            });

            if (previous) {
                await removeUnusedUploadedImages([
                    previous.image,
                    ...previous.images
                ]);
            }

            res.json({ ok: true });
        });
    }

    // ---------------------------------------------------------
    // COUPONS
    // ---------------------------------------------------------

    api.get('/admin/coupons', async (_q, res) => {
        res.json(await db.coupon.findMany());
    });

    api.put('/admin/coupons/:code', async (req: any, res) => {
        const input = z.object({
            percent: z.number().int().min(1).max(100),
            minimum: z.number().int().min(0),
            maxUses: z.number().int().min(1),
            expiresAt: z.string().datetime(),
            active: z.boolean()
        }).strict().parse(req.body);

        const code = z.string()
            .regex(/^[A-Z0-9_-]{2,40}$/)
            .parse(req.params.code);

        await transaction(async tx => {
            const data = {
                ...input,
                expiresAt: new Date(input.expiresAt)
            };

            await tx.coupon.upsert({
                where: { code },
                create: { code, ...data },
                update: data
            });

            await audit(tx, req, 'coupon.save', code);
        });

        res.json({ ok: true });
    });

    api.delete('/admin/coupons/:code', async (req: any, res) => {
        const code = z.string()
            .regex(/^[A-Z0-9_-]{2,40}$/)
            .parse(req.params.code);

        await transaction(async tx => {
            await tx.coupon.delete({
                where: { code }
            });

            await audit(tx, req, 'coupon.delete', code);
        });

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // REVIEWS
    // ---------------------------------------------------------

    api.get('/admin/reviews', async (_q, res) => {
        res.json(
            await db.review.findMany({
                orderBy: { createdAt: 'desc' },
                take: 200
            })
        );
    });

    api.patch('/admin/reviews/:id', async (req: any, res) => {
        const { approved } = z.object({
            approved: z.boolean()
        }).strict().parse(req.body);

        await transaction(async tx => {
            await tx.review.update({
                where: { id: req.params.id },
                data: { approved }
            });

            await audit(tx, req, 'review.moderate', req.params.id);
        });

        res.json({ ok: true });
    });

    api.delete('/admin/reviews/:id', async (req: any, res) => {
        await transaction(async tx => {
            await tx.review.delete({
                where: { id: req.params.id }
            });

            await audit(tx, req, 'review.delete', req.params.id);
        });

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // CONTACTS
    // ---------------------------------------------------------

    api.get('/admin/contacts', async (_q, res) => {
        res.json(
            await db.contact.findMany({
                orderBy: { createdAt: 'desc' },
                take: 200
            })
        );
    });

    api.patch('/admin/contacts/:id', async (req: any, res) => {
        const { status } = z.object({
            status: z.enum(['new', 'in-progress', 'closed'])
        }).strict().parse(req.body);

        await transaction(async tx => {
            await tx.contact.update({
                where: { id: req.params.id },
                data: { status }
            });

            await audit(tx, req, 'contact.status', req.params.id);
        });

        res.json({ ok: true });
    });

    api.delete('/admin/contacts/:id', async (req: any, res) => {
        await transaction(async tx => {
            await tx.contact.delete({
                where: { id: req.params.id }
            });

            await audit(tx, req, 'contact.delete', req.params.id);
        });

        res.json({ ok: true });
    });

    // ---------------------------------------------------------
    // CUSTOMERS
    // ---------------------------------------------------------

    api.get('/admin/customers', async (req, res) => {
        res.json(
            await db.user.findMany({
                where: {
                    email: {
                        contains: String(req.query.q || ''),
                        mode: 'insensitive'
                    }
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    verified: true,
                    createdAt: true
                },
                take: 100
            })
        );
    });

    // ---------------------------------------------------------
    // AUDIT LOG
    // ---------------------------------------------------------

    api.get('/admin/audit', async (_q, res) => {
        res.json(
            await db.audit.findMany({
                orderBy: { createdAt: 'desc' },
                take: 200
            })
        );
    });
}