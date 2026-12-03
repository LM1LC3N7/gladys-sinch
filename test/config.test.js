import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  credentialsOf,
  integerOption,
  normalizeConfig,
  validPlanId,
  validSender,
  validToken,
} from '../src/config.js';

test('integer options: strict, bounded, defaults on anything else', () => {
  assert.equal(integerOption(50, 'max_sms_per_day'), 50);
  assert.equal(integerOption('50', 'max_sms_per_day'), 50);
  assert.equal(integerOption(0, 'max_sms_per_day'), 1);
  assert.equal(integerOption(-5, 'max_sms_per_day'), 1);
  assert.equal(integerOption(1e9, 'max_sms_per_day'), 200);
  assert.equal(integerOption('', 'max_sms_per_day'), 20, "'' is not 0");
  assert.equal(integerOption(null, 'max_sms_per_day'), 20);
  assert.equal(integerOption(2.5, 'max_sms_per_day'), 20, 'a decimal is refused');
  assert.equal(integerOption('2.5', 'max_parts'), 3);
  assert.equal(integerOption(NaN, 'max_parts'), 3);
  assert.equal(integerOption(11, 'max_parts'), 10);
});

test('plan ID, token and sender checks', () => {
  assert.ok(validToken(['a1b2c3', 'd4e5f6', '0011223344'].join('')));
  for (const bad of ['short', 'with space token', 'line\nbreak-token', 'jeton-accentué-xx']) {
    assert.ok(!validToken(bad), bad);
  }
  assert.ok(validPlanId('0123456789abcdef0123456789ABCDEF'));
  for (const bad of [
    'short',
    'abc/../xyz',
    'plan id with space',
    'plan%2Fxyz',
    'a'.repeat(65),
    'plan?x=1',
  ]) {
    assert.ok(!validPlanId(bad), bad);
  }
  for (const good of ['MyHouse', 'Home2', 'abc', '+61411111111', '12345', '123'])
    assert.ok(validSender(good), good);
  for (const bad of [
    'ab',
    '12',
    '123456789',
    'My House',
    'TwelveLetter',
    '+0612345678',
    '+12',
    'é-maison',
  ]) {
    assert.ok(!validSender(bad), bad);
  }
});

test('normalizeConfig: issues by code, never the value; the region from a fixed list', () => {
  const plan = '0123456789abcdef';
  const token = ['tok', 'en0123456789'].join('');
  const c = normalizeConfig({
    region: 'au',
    service_plan_id: ` ${plan} `,
    api_token: ` ${token} `,
    recipients: '+33612345678',
    sender: 'MyHouse',
  });
  assert.deepEqual(c.issues, []);
  assert.equal(c.region, 'au');
  assert.equal(c.planId, plan);
  assert.equal(c.apiToken, token);
  assert.equal(credentialsOf(c), `au\n${plan}\n${token}`);
  for (const region of [
    'xx',
    'EU',
    '__proto__',
    'constructor',
    'https://evil.example',
    7,
    undefined,
  ]) {
    assert.equal(normalizeConfig({ region }).region, 'us', String(region));
  }
  const bad = normalizeConfig({
    service_plan_id: 'a/b',
    api_token: 'bad token',
    recipients: '0612345678',
    sender: 'My House!',
  });
  assert.deepEqual(bad.issues.sort(), ['bad_plan', 'bad_recipients', 'bad_sender', 'bad_token']);
  assert.equal(bad.apiToken, '');
  assert.equal(bad.planId, '');
  assert.deepEqual(normalizeConfig({}).issues.sort(), ['no_plan', 'no_recipients', 'no_token']);
  assert.notEqual(
    credentialsOf(normalizeConfig({ region: 'eu', service_plan_id: plan, api_token: token })),
    credentialsOf(normalizeConfig({ region: 'us', service_plan_id: plan, api_token: token })),
    'the region is part of the credentials',
  );
});
