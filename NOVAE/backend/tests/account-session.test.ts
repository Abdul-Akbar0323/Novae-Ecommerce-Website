import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

test('account password changes and remember-me session policy', { skip: process.env.RUN_DB_TESTS !== '1' }, async () => {
  const { app } = await import('../src/app.js');
  const { db, passwordHash } = await import('../src/core.js');
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.on('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/v1`;
  const id = randomUUID();
  const email = `account-${id}@example.test`;
  const originalPassword = 'original-account-password-123';
  const changedPassword = 'changed-account-password-456';
  let userId = '';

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
        return { status: response.status, data, setCookie };
      },
      async initialize() {
        await this.call('/session');
      },
    };
  }

  try {
    const user = await db.user.create({
      data: { email, name: 'Account Test', passwordHash: await passwordHash(originalPassword) },
    });
    userId = user.id;

    const standardSession = client();
    await standardSession.initialize();
    const standardLogin = await standardSession.call('/auth/login', 'POST', {
      email,
      password: originalPassword,
    });
    assert.equal(standardLogin.status, 200);
    assert.doesNotMatch(standardLogin.setCookie || '', /max-age/i);
    await standardSession.initialize();

    assert.equal((await standardSession.call('/account/password', 'POST', {
      currentPassword: 'incorrect-account-password',
      newPassword: changedPassword,
    })).status, 400);
    assert.equal((await standardSession.call('/account/password', 'POST', {
      currentPassword: originalPassword,
      newPassword: changedPassword,
    })).status, 200);

    const rememberSession = client();
    await rememberSession.initialize();
    assert.equal((await rememberSession.call('/auth/login', 'POST', {
      email,
      password: originalPassword,
      rememberMe: true,
    })).status, 401);
    const rememberedLogin = await rememberSession.call('/auth/login', 'POST', {
      email,
      password: changedPassword,
      rememberMe: true,
    });
    assert.equal(rememberedLogin.status, 200);
    assert.match(rememberedLogin.setCookie || '', /max-age=2592000/i);

    const sessions = await db.session.findMany({ where: { userId } });
    assert.equal(sessions.length, 2);
    assert.ok(sessions.some((session) => session.expiresAt.getTime() > Date.now() + 29 * 86400000));
  } finally {
    if (userId) {
      await db.session.deleteMany({ where: { userId } });
      await db.user.delete({ where: { id: userId } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await db.$disconnect();
  }
});
