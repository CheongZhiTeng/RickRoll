const HOME = 'https://fold.endfield.link/';

function destination(url) {
  if (typeof url !== 'string' || /[\\\s\x00-\x1f]/.test(url)) return 'block';
  if (/^https:\/\/fold\.endfield\.link(?::443)?(?:[/?#]|$)/i.test(url)) return 'internal';
  return /^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(url) ? 'external' : 'block';
}

function handleBack(view, canGoBack) {
  if (!view || !canGoBack) return false;
  view.goBack();
  return true;
}

module.exports = { HOME, destination, handleBack };
