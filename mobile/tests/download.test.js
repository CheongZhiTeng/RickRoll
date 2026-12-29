const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const script = readFileSync(join(__dirname, '../../download.js'), 'utf8');
const mirroredFile = 'FOLD-v1.0.0.apk';
const mirror = {hidden:false, href:'./downloads/' + mirroredFile, download:mirroredFile};
const url = 'https://github.com/CheongZhiTeng/RickRoll/releases/download/v1.0.1/FOLD-v1.0.1.apk';
const asset = {name:'FOLD-v1.0.1.apk', size:123, state:'uploaded', browser_download_url:url};
async function display(response, userAgent = 'Chrome') {
  const button = {hidden:true};
  Object.defineProperty(button, 'removeAttribute', {value(name) { delete this[name]; }});
  let calls = 0;
  await vm.runInNewContext(script, {
    navigator: {userAgent},
    document: {querySelector: () => button},
    fetch: async () => {
      calls++;
      if (!response) throw Error('Offline');
      return {ok:response.ok !== false, json:async () => ({tag_name:'v1.0.1', assets:[asset], ...response})};
    }
  });
  return {button, calls};
}

test('a verified release other than the mirrored version can replace the download URL', async () => {
  assert.deepEqual((await display({})).button, {hidden:false, href:url});
});

test('the direct download stays available when GitHub lookup fails or returns the mirrored version', async () => {
  for (const response of [null, {ok:false}, {draft:true}, {prerelease:true}, {assets:[]},
    {tag_name:'v1.0.0'}, {tag_name:'test'}, {assets:[{...asset, size:0}]},
    {assets:[{...asset, browser_download_url:'https://other.org/'}]}]) {
    assert.deepEqual((await display(response)).button, mirror);
  }
});

test('the Android wrapper never checks for a download', async () => {
  assert.deepEqual(await display({}, 'Android FOLDMobile/1'), {button:{hidden:true}, calls:0});
});
