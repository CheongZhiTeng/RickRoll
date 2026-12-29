// Fail closed before the first release, on rate limits and inside the wrapper.
async function showDownload() {
  if (/\bFOLDMobile\//i.test(navigator.userAgent)) return;
  const repo = 'CheongZhiTeng/RickRoll';
  const response = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
    credentials: 'omit', referrerPolicy: 'no-referrer'
  });
  if (!response.ok) return;
  const release = await response.json();
  const tag = release.tag_name;
  if (release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(tag)) return;
  const name = 'FOLD-' + tag + '.apk';
  const url = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name;
  if (!release.assets.some(asset => asset.name === name && asset.state === 'uploaded'
    && asset.size > 0 && asset.browser_download_url === url)) return;
  const button = document.querySelector('#android-download');
  button.href = url;
  button.hidden = false;
}
showDownload().catch(() => {});
