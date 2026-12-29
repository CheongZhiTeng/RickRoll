async function showDownload() {
  if (/\bFOLDMobile\//i.test(navigator.userAgent)) return;
  const button = document.querySelector('#android-download');
  const mirroredTag = 'v1.0.0';
  // The Pages branch serves a verified copy without a release API or CDN redirect.
  const mirroredFile = 'FOLD-' + mirroredTag + '.apk';
  button.href = './downloads/' + mirroredFile;
  button.download = mirroredFile;
  button.hidden = false;

  const repo = 'CheongZhiTeng/RickRoll';
  const response = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', {
    credentials: 'omit', referrerPolicy: 'no-referrer'
  });
  if (!response.ok) return;
  const release = await response.json();
  const tag = release.tag_name;
  if (release.draft || release.prerelease || tag === mirroredTag || !/^v\d+\.\d+\.\d+$/.test(tag)) return;
  const name = 'FOLD-' + tag + '.apk';
  const url = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name;
  if (!release.assets.some(asset => asset.name === name && asset.state === 'uploaded'
    && asset.size > 0 && asset.browser_download_url === url)) return;
  button.href = url;
  button.removeAttribute('download');
}
showDownload().catch(() => {});
