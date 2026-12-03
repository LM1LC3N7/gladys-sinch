// -----------------------------------------------------------------------------
// Keys of the manifest, bounds and delays. The manifest keys are forever: a
// renamed key is a removed key for every scene and configuration using it.
// -----------------------------------------------------------------------------

import { readFileSync } from 'node:fs';

/** The version of this integration, from package.json (copied in the image). */
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export const VERSION = pkg.version;
export const USER_AGENT = `gladys-sinch/${VERSION} (+https://github.com/LM1LC3N7/gladys-sinch)`;

/**
 * The Sinch SMS REST API (https://developers.sinch.com/docs/sms/api-reference/,
 * read on 2026-12-03): one host per region of the account, the service plan ID
 * in the path, the API token as a Bearer token. The hosts are fixed here: the
 * configuration only picks one of them, never types a host.
 */
export const REGIONS = {
  us: 'https://us.sms.api.sinch.com',
  eu: 'https://eu.sms.api.sinch.com',
  au: 'https://au.sms.api.sinch.com',
  br: 'https://br.sms.api.sinch.com',
  ca: 'https://ca.sms.api.sinch.com',
};
/** POST: send a batch (one message here); GET: list the batches (the check button). */
export const batchesPath = (planId) => `/xms/v1/${encodeURIComponent(planId)}/batches`;
/** `client_reference` of every batch: shown in the Sinch history. */
export const CLIENT_REFERENCE = 'gladys';

export const CONFIG = {
  REGION: 'region',
  PLAN_ID: 'service_plan_id',
  API_TOKEN: 'api_token',
  RECIPIENTS: 'recipients',
  SENDER: 'sender',
  MAX_PER_DAY: 'max_sms_per_day',
  MAX_PARTS: 'max_parts',
  ACCENTS: 'accents',
};

export const ACTIONS = { CHECK: 'check_account', TEST: 'send_test' };
export const SCENE_ACTION = 'send_sms';

/** Defaults, mirrored by the manifest (test/manifest.test.js ties them). */
export const DEFAULTS = {
  [CONFIG.REGION]: 'us',
  [CONFIG.MAX_PER_DAY]: 20,
  [CONFIG.MAX_PARTS]: 3,
  [CONFIG.ACCENTS]: 'keep',
};
/** Integer bounds [min, max] of the numeric options. */
export const BOUNDS = {
  [CONFIG.MAX_PER_DAY]: [1, 200],
  [CONFIG.MAX_PARTS]: [1, 10],
};
export const ACCENT_MODES = ['keep', 'simplify'];

/** At most this many numbers in the configured list. */
export const MAX_RECIPIENTS = 10;
/** The window of the daily cap (rolling), in ms. */
export const CAP_WINDOW = 24 * 60 * 60_000;

/** One request, from the first byte to the last byte of the answer. */
export const HTTP_TIMEOUT = 10_000;
/** The answers read are small: anything larger is cut. */
export const MAX_ANSWER_BYTES = 64 * 1024;
/**
 * Scene action budget: the manifest's timeout_seconds (60 s) counts from the
 * moment the scene reaches the action, Gladys' own wait for the connection
 * (up to 15 s) included: 40 s here leave that room.
 */
export const SCENE_BUDGET = 40_000;
/** Test button budget: under the manifest's timeout_seconds (30 s). */
export const BUTTON_BUDGET = 25_000;
/** Jobs waiting for their turn (one request in flight at a time). */
export const MAX_QUEUE = 20;

/** Pause after a 429 or a 5xx: Retry-After when given, bounded, growing on repeat. */
export const PAUSE_MIN = 60_000;
export const PAUSE_MAX = 6 * 60 * 60_000;

/** /data: a read taking longer counts as unreadable (read again every 10 s). */
export const LOAD_TIMEOUT = 3_000;
/** /data: read again every 10 s while unreadable; a save never waits longer than this. */
export const STORE_RETRY = 10_000;
export const SAVE_TIMEOUT = 3_000;
export const STATUS_TIMEOUT = 4_000;
export const MAX_STATE_BYTES = 64 * 1024;
/**
 * Spare budget while /data is unreadable or a save fails: a send past it is
 * refused, since its count could not survive a restart. Counted in memory over
 * the same rolling 24 hours (SMS parts).
 */
export const SPARE_SMS = 2;
/** Sends remembered for the cap (at most 200 SMS per 24 h). */
export const MAX_SENDS_KEPT = 400;

/**
 * What a request needs before the deadline: the save before it, the request,
 * the save after it, and a margin.
 */
export const SEND_MARGIN = HTTP_TIMEOUT + 2 * SAVE_TIMEOUT + 500;
