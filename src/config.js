// -----------------------------------------------------------------------------
// The configuration typed in Gladys, read strictly. An option out of its
// bounds is brought back inside them; an empty or unreadable one takes its
// default. The credentials, the sender and the numbers are checked here; what
// is wrong is said by a code (`issues`), never by echoing the value.
// -----------------------------------------------------------------------------

import { ACCENT_MODES, BOUNDS, CONFIG, DEFAULTS, REGIONS } from './constants.js';
import { PhoneError, parseRecipients } from './phone.js';

/** A strict integer option: '' or text = the default; a decimal refused; bounded. */
export function integerOption(raw, key) {
  const [min, max] = BOUNDS[key];
  let n;
  if (typeof raw === 'number') n = raw;
  else if (typeof raw === 'string' && /^\s*-?\d+\s*$/.test(raw)) n = Number(raw);
  if (!Number.isInteger(n)) return DEFAULTS[key];
  return Math.min(max, Math.max(min, n));
}

/** The API token: printable ASCII only, 8 to 200 characters (never CR, LF, a control or a space). */
export const validToken = (token) =>
  typeof token === 'string' && /^[\x21-\x7e]{8,200}$/.test(token);

/**
 * The service plan ID: it goes into the path of every request, so letters and
 * digits only (Sinch shows 32 hexadecimal characters), 8 to 64.
 */
export const validPlanId = (id) => typeof id === 'string' && /^[A-Za-z0-9]{8,64}$/.test(id);

/**
 * A sender: an alpha tag (3 to 11 letters or digits, at least one letter), a
 * short code (3 to 8 digits) or a number in the international format.
 */
export const validSender = (sender) =>
  typeof sender === 'string' &&
  ((/^[A-Za-z0-9]{3,11}$/.test(sender) && /[A-Za-z]/.test(sender)) ||
    /^\d{3,8}$/.test(sender) ||
    /^\+[1-9]\d{7,14}$/.test(sender));

export function normalizeConfig(raw = {}) {
  const issues = [];
  const region = Object.hasOwn(REGIONS, raw[CONFIG.REGION] ?? '')
    ? raw[CONFIG.REGION]
    : DEFAULTS[CONFIG.REGION];
  const planId = typeof raw[CONFIG.PLAN_ID] === 'string' ? raw[CONFIG.PLAN_ID].trim() : '';
  if (!planId) issues.push('no_plan');
  else if (!validPlanId(planId)) issues.push('bad_plan');
  const apiToken = typeof raw[CONFIG.API_TOKEN] === 'string' ? raw[CONFIG.API_TOKEN].trim() : '';
  if (!apiToken) issues.push('no_token');
  else if (!validToken(apiToken)) issues.push('bad_token');

  const sender = typeof raw[CONFIG.SENDER] === 'string' ? raw[CONFIG.SENDER].trim() : '';
  if (sender && !validSender(sender)) issues.push('bad_sender');

  let recipients = [];
  try {
    recipients = parseRecipients(raw[CONFIG.RECIPIENTS]);
  } catch (err) {
    if (!(err instanceof PhoneError)) throw err;
    issues.push('bad_recipients');
  }
  if (!recipients.length && !issues.includes('bad_recipients')) issues.push('no_recipients');

  const accents = ACCENT_MODES.includes(raw[CONFIG.ACCENTS])
    ? raw[CONFIG.ACCENTS]
    : DEFAULTS[CONFIG.ACCENTS];
  const bad = (code) => issues.includes(code);
  return {
    region,
    planId: bad('bad_plan') ? '' : planId,
    apiToken: bad('bad_token') ? '' : apiToken,
    sender: bad('bad_sender') ? '' : sender,
    recipients,
    maxPerDay: integerOption(raw[CONFIG.MAX_PER_DAY], CONFIG.MAX_PER_DAY),
    maxParts: integerOption(raw[CONFIG.MAX_PARTS], CONFIG.MAX_PARTS),
    accents,
    issues,
  };
}

/**
 * The credentials as one value (for the refusal mark and change detection):
 * the region is part of them, since a token is refused by the host of
 * another region.
 */
export const credentialsOf = (config) => `${config.region}\n${config.planId}\n${config.apiToken}`;
