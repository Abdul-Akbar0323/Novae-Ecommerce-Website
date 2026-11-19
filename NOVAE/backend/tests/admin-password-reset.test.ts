import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test('admin password reset emails only admins and enforces one-time expiry', { skip: process.env.RUN_DB_TESTS !== '1' }, async () => {
  const { app } = await import('../src/app.js');
  const { db, hash, passwordHash, passwordMatches } = await import('../src/core.js');
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.on('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/v1`;
  const id = randomUUID();
  const adminEmail = `admin-reset-${id}@example.test`;
  const customerEmail = `customer-reset-${id}@example.test`;
  const unknownEmail = `unknown-reset-${id}@example.test`;
  const oldPassword = 'original-administrator-password';
  const newPassword = 'updated-administrator-password';
  const expiredPassword = 'expired-administrator-password';
  let adminId = '';
  let customerId = '';

  function client() {
    let cookie = '';
    let csrf = '';
    return {
      async call(path: string, method = 'GET', body?: unknown) {
        const response = await fetch(`${base}${path}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(cookie ? { Cookie: cookie } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const setCookie = response.headers.get('set-cookie');
        if (setCookie) cookie = setCookie.split(';')[0];
        const data = await response.json();
        if (path === '/session') csrf = data.csrf;
        return { status: response.status, data };
      },
      async initialize() {
        await this.call('/session');
      },
      async cleanup() {
        if (cookie) {
          const value = cookie.slice(cookie.indexOf('=') + 1);
          await db.session.deleteMany({ where: { id: hash(value) } });
        }
      },
    };
  }

  const adminClient = client();
  const requestClient = client();
  const customerClient = client();
  const recoveryClient = client();

  try {
    const [admin, customer] = await Promise.all([
      db.user.create({
        data: { email: adminEmail, name: 'Reset Test Admin', role: 'ADMIN', passwordHash: await passwordHash(oldPassword) },
      }),
      db.user.create({
        data: { email: customerEmail, name: 'Reset Test Customer', passwordHash: await passwordHash(oldPassword) },
      }),
    ]);
    adminId = admin.id;
    customerId = customer.id;

    await Promise.all([
      adminClient.initialize(),
      requestClient.initialize(),
      customerClient.initialize(),
      recoveryClient.initialize(),
    ]);
    const activeAdminLogin = await adminClient.call('/auth/login', 'POST', { email: adminEmail, password: oldPassword });
    assert.equal(activeAdminLogin.status, 200);
    await adminClient.initialize();

    const adminRequest = await requestClient.call('/admin/auth/reset-request', 'POST', { email: adminEmail });
    const customerRequest = await customerClient.call('/admin/auth/reset-request', 'POST', { email: customerEmail });
    const unknownRequest = await recoveryClient.call('/admin/auth/reset-request', 'POST', { email: unknownEmail });
    assert.equal(adminRequest.status, 200);
    assert.equal(adminRequest.data.message, 'If an account exists for that email, a password reset link has been sent.');
    assert.deepEqual(customerRequest.data, unknownRequest.data);
    assert.deepEqual(customerRequest.data, adminRequest.data);

    const adminToken = await db.token.findFirstOrThrow({ where: { userId: adminId, kind: 'admin-reset' } });
    assert.equal(adminToken.id.length, 64);
    assert.ok(adminToken.expiresAt.getTime() > Date.now() + 59 * 60 * 1000);
    assert.equal(await db.token.count({ where: { userId: customerId, kind: 'admin-reset' } }), 0);

    const email = await db.emailJob.findFirstOrThrow({
      where: { recipient: adminEmail, subject: 'Reset your NOVAÉ administrator password' },
      orderBy: { createdAt: 'desc' },
    });
    const tokenMatch = email.text.match(/admin\?adminReset=([a-f0-9]{64})/);
    assert.ok(tokenMatch);

    const reset = await requestClient.call('/admin/auth/reset', 'POST', { token: tokenMatch[1], password: newPassword });
    assert.equal(reset.status, 200);
    const updatedAdmin = await db.user.findUniqueOrThrow({ where: { id: adminId } });
    assert.equal(await passwordMatches(newPassword, updatedAdmin.passwordHash), true);
    assert.equal(await db.session.count({ where: { userId: adminId } }), 0);
    assert.equal((await requestClient.call('/admin/auth/reset', 'POST', { token: tokenMatch[1], password: newPassword })).status, 400);

    const oldLogin = await recoveryClient.call('/auth/login', 'POST', { email: adminEmail, password: oldPassword });
    assert.equal(oldLogin.status, 401);
    const newLogin = await recoveryClient.call('/auth/login', 'POST', { email: adminEmail, password: newPassword });
    assert.equal(newLogin.status, 200);

    const expiringRequest = await requestClient.call('/admin/auth/reset-request', 'POST', { email: adminEmail });
    assert.equal(expiringRequest.status, 200);
    const expiringToken = await db.token.findFirstOrThrow({ where: { userId: adminId, kind: 'admin-reset' } });
    await db.token.update({ where: { id: expiringToken.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const expiringEmail = await db.emailJob.findFirstOrThrow({
      where: { recipient: adminEmail, subject: 'Reset your NOVAÉ administrator password' },
      orderBy: { createdAt: 'desc' },
    });
    const expiringMatch = expiringEmail.text.match(/admin\?adminReset=([a-f0-9]{64})/);
    assert.ok(expiringMatch);
    const expiredReset = await requestClient.call('/admin/auth/reset', 'POST', {
      token: expiringMatch[1],
      password: expiredPassword,
    });
    assert.equal(expiredReset.status, 400);

    const customerFlow = await customerClient.call('/auth/reset-request', 'POST', { email: customerEmail });
    assert.equal(customerFlow.status, 200);
    assert.equal(await db.token.count({ where: { userId: customerId, kind: 'reset' } }), 1);
  } finally {
    await Promise.all([
      adminClient.cleanup(),
      requestClient.cleanup(),
      customerClient.cleanup(),
      recoveryClient.cleanup(),
    ]);
    if (adminId) await db.user.delete({ where: { id: adminId } });
    if (customerId) await db.user.delete({ where: { id: customerId } });
    await db.emailJob.deleteMany({ where: { recipient: { in: [adminEmail, customerEmail] } } });
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.$disconnect();
  }
});
