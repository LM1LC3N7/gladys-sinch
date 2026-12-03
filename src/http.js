// -----------------------------------------------------------------------------
// The only network code: one HTTPS request to the Sinch SMS REST API of the
// region of the account, with a timeout, the module's User-Agent,
// `Accept: application/json`, the API token as a Bearer token, no redirect
// followed, and an answer read up to a bound.
//
// Every failure says whether the message may have left (`sent`):
//   - 'no'    : nothing was taken (a 400, 401, 403, 404, 405 or 415, the
//               statuses Sinch documents for a request it did not perform; a
//               429; a redirect; a name or connection refused before the
//               request left);
//   - 'maybe' : the request may have reached Sinch (a timeout, a connection
//               cut, a 5xx, any other 4xx (408, 409, 413, 418, a relay's
//               499...), a 2xx that does not read or carries no batch ID).
//               Such a send is never tried again: a second try could be a
//               second paid message.
// The token travels in the Authorization header only; no message here ever
// contains it, nor the service plan ID, nor a phone number, nor what Sinch
// answered word for word (only its documented error code).
// -----------------------------------------------------------------------------

import { HTTP_TIMEOUT, MAX_ANSWER_BYTES, REGIONS, USER_AGENT } from './constants.js';

export class SendError extends Error {
  /**
   * `code`: 'refused' (401), 'forbidden' (403 without a known code), 'account'
   * (blocked_account), 'recipient' (illegal_number_type), 'invalid' (400 and
   * the other documented 403 codes), 'not_found' (404: unknown service plan
   * ID), 'rate_limited' (429), 'server' (5xx), 'http' (other status),
   * 'redirect', 'timeout', 'network', 'too_large', 'unreadable', 'unknown_status'.
   */
  constructor(code, { status, sent = 'no', retryAfter, detail } = {}) {
    super(status ? `Sinch answered ${status} (${code})` : `Sinch request failed (${code})`);
    this.name = 'SendError';
    this.code = code;
    this.status = status;
    this.sent = sent;
    this.retryAfter = retryAfter;
    this.detail = detail;
  }
}

/**
 * Error codes Sinch documents in the body of a 403 (status codes page of the
 * SMS REST API): the request was valid but not performed.
 */
export const FORBIDDEN_CODES = {
  blocked_account: 'account',
  illegal_number_type: 'recipient',
  missing_callback_url: 'invalid',
  unknown_group: 'invalid',
};

/**
 * Statuses Sinch documents as a request it did not take: 400 (does not match
 * the API), 403 (valid but not performed), 404 (no such path or service plan),
 * 405 (wrong method), 415 (wrong content type). Any other 4xx may have left.
 */
const CERTAIN_REFUSALS = new Set([400, 403, 404, 405, 415]);

/** Connection failures that happen before the request is written: nothing left. */
const BEFORE_SENDING =
  /^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH|EADDRNOTAVAIL|UND_ERR_CONNECT_TIMEOUT|ERR_TLS_|CERT_|DEPTH_ZERO|SELF_SIGNED|UNABLE_TO_|ERR_SSL_)/;

/** Retry-After (seconds or an HTTP date) -> milliseconds, undefined when absent or invalid. */
export function retryAfterMs(value, now) {
  if (typeof value !== 'string' || value.length > 64) return undefined;
  if (/^\d+$/.test(value.trim())) return Number(value) * 1000;
  if (!/^[A-Za-z]{3}, /.test(value)) return undefined;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : undefined;
}

/** The body as text, refused past `limit` bytes (read in chunks, never whole). */
export async function readBounded(response, limit) {
  const tooLarge = () => new SendError('too_large', { status: response.status });
  const declared = Number(response.headers?.get?.('content-length'));
  if (Number.isFinite(declared) && declared > limit) {
    await response.body?.cancel?.().catch(() => {});
    throw tooLarge();
  }
  if (!response.body?.getReader) {
    const text = await response.text();
    if (Buffer.byteLength(text) > limit) throw tooLarge();
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString('utf8');
}

/** A documented error code of Sinch ("syntax_invalid_json"), never free text. */
export const errorCode = (value) =>
  typeof value === 'string' && /^[a-z][a-z0-9_]{2,59}$/.test(value) ? value : undefined;

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function failure(err, sentIfUnknown) {
  if (err instanceof SendError) return err;
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    return new SendError('timeout', { sent: sentIfUnknown });
  }
  const code = String(err?.cause?.code ?? err?.code ?? '');
  return new SendError('network', { sent: BEFORE_SENDING.test(code) ? 'no' : sentIfUnknown });
}

/**
 * One request to the host of `region` (a key of REGIONS, never a typed host).
 * Resolves `{ status, json }` (json undefined when a 2xx body does not read);
 * throws a SendError otherwise. `body` marks a send: a failure whose outcome
 * is unknown is then `sent: 'maybe'`.
 */
export async function request(
  path,
  {
    region,
    apiToken,
    body,
    fetchImpl = globalThis.fetch,
    now = Date.now,
    timeout = HTTP_TIMEOUT,
    limit = MAX_ANSWER_BYTES,
  },
) {
  const post = body !== undefined;
  const unknown = post ? 'maybe' : 'no';
  const base = Object.hasOwn(REGIONS, region ?? '') ? REGIONS[region] : undefined;
  if (!base) throw new SendError('invalid');
  const headers = {
    'User-Agent': USER_AGENT,
    Accept: 'application/json',
    Authorization: `Bearer ${apiToken}`,
  };
  if (post) headers['Content-Type'] = 'application/json';
  const signal = AbortSignal.timeout(Math.max(1, timeout));
  let response;
  try {
    response = await fetchImpl(`${base}${path}`, {
      method: post ? 'POST' : 'GET',
      headers,
      body: post ? JSON.stringify(body) : undefined,
      signal,
      redirect: 'manual',
    });
  } catch (err) {
    throw failure(err, unknown);
  }
  const { status } = response;
  if (status >= 200 && status < 300) {
    // Taken: an answer that does not read never turns it into "not sent".
    let json;
    try {
      json = parse(await readBounded(response, limit));
    } catch (err) {
      if (!(err instanceof SendError)) throw failure(err, unknown);
      json = undefined;
    }
    return { status, json };
  }
  let text = '';
  try {
    if (status >= 400 && status < 500) text = await readBounded(response, 4096);
    else await response.body?.cancel?.().catch(() => {});
  } catch {
    text = '';
  }
  const code = errorCode(parse(text)?.code);
  if (status >= 300 && status < 400) throw new SendError('redirect', { status });
  if (status === 401) throw new SendError('refused', { status, detail: code });
  if (status === 429) {
    const served = Date.parse(response.headers?.get?.('date') ?? '');
    throw new SendError('rate_limited', {
      status,
      retryAfter: retryAfterMs(
        response.headers?.get?.('retry-after'),
        Number.isFinite(served) ? served : now(),
      ),
    });
  }
  // A 5xx to a send: Sinch may have taken it before failing.
  if (status >= 500) throw new SendError('server', { status, sent: unknown });
  if (status === 403) {
    throw new SendError(FORBIDDEN_CODES[code] ?? 'forbidden', { status, detail: code });
  }
  if (status === 400) throw new SendError('invalid', { status, detail: code });
  if (status === 404) throw new SendError('not_found', { status });
  if (CERTAIN_REFUSALS.has(status)) throw new SendError('http', { status, detail: code });
  // Any other 4xx (408, 409, 413, 418, a relay's 499...) is not documented as a
  // refusal: the message may have left.
  throw new SendError('http', { status, detail: code, sent: unknown });
}

/**
 * The outcome of a 2xx answer to a send of ONE batch: `{ id }` when Sinch
 * took it (a batch with its ID, not canceled), else a SendError with
 * `sent: 'maybe'` (Sinch documents that a 201 may carry an error object: what
 * it means for the message is not documented, so it is never sent again).
 */
export function readSendAnswer(json, status) {
  const id =
    typeof json?.id === 'string' && /^[A-Za-z0-9]{8,64}$/.test(json.id) ? json.id : undefined;
  if (id && json.canceled !== true) return { id };
  throw new SendError(json === undefined ? 'unreadable' : 'unknown_status', {
    status,
    sent: 'maybe',
    detail: errorCode(json?.code),
  });
}
