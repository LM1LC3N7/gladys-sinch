import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SendError, readBounded, readSendAnswer, request, retryAfterMs } from '../src/http.js';
import { USER_AGENT } from '../src/constants.js';
import { PLAN, TOKEN, fetchError, json, sinchError } from './helpers/app.js';

const call = (out, { get = false, seen } = {}) =>
  request(`/xms/v1/${PLAN}/batches`, {
    region: 'eu',
    apiToken: TOKEN,
    body: get ? undefined : { x: 1 },
    fetchImpl: async (url, init) => {
      seen?.push({ url, init });
      if (typeof out === 'string') throw fetchError(out);
      return out;
    },
    now: () => Date.parse('2026-11-14T09:00:00Z'),
  });

test('Retry-After: seconds or an HTTP date, nothing else', () => {
  const now = Date.parse('2026-11-14T09:00:00Z');
  assert.equal(retryAfterMs('120', now), 120_000);
  assert.equal(retryAfterMs('Sat, 14 Nov 2026 09:05:00 GMT', now), 300_000);
  assert.equal(retryAfterMs('Sat, 14 Nov 2026 08:00:00 GMT', now), 0);
  for (const bad of [undefined, '', '-5', '1.5', '2026-11-14', 'x'.repeat(100)]) {
    assert.equal(retryAfterMs(bad, now), undefined, String(bad));
  }
});

test('a body larger than the bound is cut before being read whole', async () => {
  const declared = new Response('x', { headers: { 'content-length': '999999' } });
  await assert.rejects(readBounded(declared, 100), { code: 'too_large' });
  let pulled = 0;
  const stream = new ReadableStream({
    pull(controller) {
      pulled += 1;
      controller.enqueue(new Uint8Array(1000));
      if (pulled > 1000) controller.close();
    },
  });
  await assert.rejects(readBounded(new Response(stream), 5000), { code: 'too_large' });
  assert.ok(pulled < 20, `stopped early (${pulled} chunks)`);
  assert.equal(await readBounded(new Response('{"a":1}'), 100), '{"a":1}');
});

test('each status says whether the message may have left', async () => {
  for (const [out, code, sent] of [
    ['timeout', 'timeout', 'maybe'],
    ['ECONNRESET', 'network', 'maybe'],
    ['ENOTFOUND', 'network', 'no'],
    ['ECONNREFUSED', 'network', 'no'],
    ['CERT_HAS_EXPIRED', 'network', 'no'],
    [json({}, 500), 'server', 'maybe'],
    [json({}, 503), 'server', 'maybe'],
    [json({}, 401), 'refused', 'no'],
    [json({}, 403), 'forbidden', 'no'],
    [json({}, 400), 'invalid', 'no'],
    [new Response(null, { status: 404 }), 'not_found', 'no'],
    [json({}, 405), 'http', 'no'],
    [json({}, 415), 'http', 'no'],
    [json({}, 429), 'rate_limited', 'no'],
    [json({}, 408), 'http', 'maybe'],
    [json({}, 409), 'http', 'maybe'],
    [json({}, 413), 'http', 'maybe'],
    [json({}, 422), 'http', 'maybe'],
    [json({}, 499), 'http', 'maybe'],
    [sinchError(400, 'syntax_constraint_violation'), 'invalid', 'no'],
    [sinchError(403, 'blocked_account'), 'account', 'no'],
    [sinchError(403, 'illegal_number_type'), 'recipient', 'no'],
    [sinchError(403, 'missing_callback_url'), 'invalid', 'no'],
    [sinchError(403, 'unknown_group'), 'invalid', 'no'],
    [sinchError(403, 'something_new'), 'forbidden', 'no'],
    [new Response(null, { status: 301, headers: { location: 'https://x' } }), 'redirect', 'no'],
  ]) {
    await assert.rejects(call(out), (err) => {
      assert.ok(err instanceof SendError);
      assert.equal(err.code, code, String(out?.status ?? out));
      assert.equal(err.sent, sent, String(out?.status ?? out));
      return true;
    });
  }
  // A GET never "may have left".
  await assert.rejects(call('timeout', { get: true }), { code: 'timeout', sent: 'no' });
  await assert.rejects(call(json({}, 502), { get: true }), { code: 'server', sent: 'no' });
});

test('a 2xx resolves even when its body does not read', async () => {
  assert.deepEqual(await call(json({ a: 1 })), { status: 200, json: { a: 1 } });
  assert.deepEqual(await call(new Response('{', { status: 200 })), {
    status: 200,
    json: undefined,
  });
  const big = new Response('x'.repeat(100_000), { status: 200 });
  assert.deepEqual(await call(big), { status: 200, json: undefined });
});

test('readSendAnswer: a batch ID, else it may have left', () => {
  const id = '01FC66621XXXXX119Z8PMV1QPQ';
  assert.deepEqual(readSendAnswer({ id, canceled: false, type: 'mt_text' }, 201), { id });
  assert.deepEqual(readSendAnswer({ id }, 200), { id });
  for (const body of [
    { id, canceled: true },
    { id: 'a b<' },
    { id: 'x'.repeat(65) },
    { id: 12345678 },
    { code: 'syntax_constraint_violation', text: 'x' },
    {},
    [],
  ]) {
    assert.throws(() => readSendAnswer(body, 201), { code: 'unknown_status', sent: 'maybe' });
  }
  assert.throws(() => readSendAnswer(undefined, 201), { code: 'unreadable', sent: 'maybe' });
});

test('a 4xx gives its error code only, never its free text', async () => {
  await assert.rejects(
    call(json({ code: 'syntax_invalid_parameter_format', text: 'bad +33612345678' }, 400)),
    (err) => {
      assert.equal(err.code, 'invalid');
      assert.equal(err.detail, 'syntax_invalid_parameter_format');
      assert.doesNotMatch(`${err.message} ${err.detail}`, /3361/);
      return true;
    },
  );
  await assert.rejects(call(json({ code: 'free text here' }, 400)), (err) => {
    assert.equal(err.detail, undefined);
    return true;
  });
});

test('the host comes only from the fixed list of regions', async () => {
  for (const region of ['evil.example', '__proto__', undefined]) {
    let fetched = false;
    await assert.rejects(
      request('/x', {
        region,
        apiToken: TOKEN,
        fetchImpl: async () => {
          fetched = true;
          return json({});
        },
      }),
      { code: 'invalid', sent: 'no' },
    );
    assert.equal(fetched, false, String(region));
  }
});

test('a 429 carries Retry-After, read against the server date', async () => {
  await assert.rejects(call(json({}, 429, { 'retry-after': '90' })), { retryAfter: 90_000 });
  await assert.rejects(
    call(
      json({}, 429, {
        'retry-after': 'Sat, 14 Nov 2026 10:02:00 GMT',
        date: 'Sat, 14 Nov 2026 10:00:00 GMT',
      }),
    ),
    { retryAfter: 120_000 },
  );
});

test('headers: Bearer token, JSON both ways, User-Agent; GET without a body', async () => {
  const seen = [];
  await call(json({}), { seen });
  await call(json({}), { seen, get: true });
  const [post, get] = seen;
  assert.equal(post.url, `https://eu.sms.api.sinch.com/xms/v1/${PLAN}/batches`);
  assert.equal(post.init.method, 'POST');
  assert.equal(post.init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(post.init.headers['User-Agent'], USER_AGENT);
  assert.equal(post.init.headers.Accept, 'application/json');
  assert.equal(post.init.headers['Content-Type'], 'application/json');
  assert.equal(post.init.body, '{"x":1}');
  assert.equal(post.init.redirect, 'manual');
  assert.equal(get.init.method, 'GET');
  assert.equal(get.init.body, undefined);
  assert.equal(get.init.headers['Content-Type'], undefined);
});

test('a 4xx body is read up to 4 KB only', async () => {
  let pulled = 0;
  const stream = new ReadableStream({
    pull(controller) {
      pulled += 1;
      controller.enqueue(new TextEncoder().encode('{"code":"x",' + ' '.repeat(1000)));
      if (pulled > 10_000) controller.close();
    },
  });
  await assert.rejects(call(new Response(stream, { status: 400 })), { code: 'invalid' });
  assert.ok(pulled < 20, `stopped early (${pulled} chunks)`);
});
