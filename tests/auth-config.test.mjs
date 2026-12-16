import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readSupabaseConfig } from '../src/services/supabase/config.ts';
import { isStrongPassword } from '../src/features/auth/password-policy.ts';

const appConfig = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
const packageConfig = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('Expo configuration targets mobile devices only', () => {
  assert.deepEqual(appConfig.expo.platforms, ['android', 'ios']);
  assert.equal(appConfig.expo.web, undefined);
  assert.equal(packageConfig.scripts.web, undefined);
  assert.equal(packageConfig.dependencies['react-dom'], undefined);
  assert.equal(packageConfig.dependencies['react-native-web'], undefined);
});

test('only a base HTTPS URL and Publishable Key are accepted in the client', () => {
  const key = 'sb_publishable_test';
  assert.deepEqual(readSupabaseConfig('https://example.supabase.co', key), { url: 'https://example.supabase.co', key });
  assert.equal(readSupabaseConfig('https://example.supabase.co/rest/v1/', key), null);
  assert.equal(readSupabaseConfig('http://example.supabase.co', key), null);
  assert.equal(readSupabaseConfig('https://example.supabase.co', 'sb_secret_do_not_bundle'), null);
  assert.equal(readSupabaseConfig('https://example.supabase.co', 'service_role_key'), null);
  assert.deepEqual(readSupabaseConfig('http://127.0.0.1:54321', key), { url: 'http://127.0.0.1:54321', key });
});

test('new passwords meet the dashboard policy before submission', () => {
  assert.equal(isStrongPassword('OnlyLettersLongEnough'), false);
  assert.equal(isStrongPassword('Short1!'), false);
  assert.equal(isStrongPassword('longpassword123!'), false);
  assert.equal(isStrongPassword('StrongPassword123!'), true);
});
