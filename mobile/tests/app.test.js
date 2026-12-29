const test = require('node:test');
const assert = require('node:assert/strict');
const { HOME, destination, handleBack } = require('../navigation');
const { expo } = require('../app.json');

test('app and release identity', () => {
  assert.equal(expo.name, 'FOLD');
  assert.equal(expo.android.package, 'link.endfield.fold');
  assert.equal(expo.version, require('../package.json').version);
  assert.match(expo.version, /^\d+\.\d+\.\d+$/);
  assert.ok(Number.isSafeInteger(expo.android.versionCode) && expo.android.versionCode > 0);
  if (process.env.GITHUB_REF_TYPE === 'tag') {
    assert.equal(process.env.GITHUB_REF_NAME, 'v' + expo.version);
  }
});

test('only the exact production origin can stay in the WebView', () => {
  for (const url of [HOME, HOME + 'page?x=1#y', 'https://fold.endfield.link:443/a']) {
    assert.equal(destination(url), 'internal');
  }
  for (const url of ['https://fold.endfield.link.test/', 'http://fold.endfield.link/', 'https://example.org']) {
    assert.equal(destination(url), 'external');
  }
  for (const url of ['javascript:alert(1)', 'file:///a', 'intent://test', 'data:,test',
    'https://fold.endfield.link@evil.com/', 'https://fold.endfield.link\\@evil.com', null]) {
    assert.equal(destination(url), 'block');
  }
});

test('Android back consumes history only when available', () => {
  let count = 0;
  const view = { goBack() { count++; } };
  assert.equal(handleBack(view, false), false);
  assert.equal(handleBack(null, true), false);
  assert.equal(handleBack(view, true), true);
  assert.equal(count, 1);
});
