'use strict';

const FOLLOWING = '/?variant=following';
const HOME_MARK = 'data-ig-unhook-home';
const EXPLORE_MARK = 'data-ig-unhook-explore';
const GRID_MARK = 'data-ig-unhook-grid';
const TILE = 'a[href*="/p/"], a[href*="/reel/"]';
const HOME_CANDIDATES = [
  'a[href="/"]',
  'a[href^="/?"]',
  'a[href="https://www.instagram.com/"]',
  'a[href^="https://www.instagram.com/?"]',
].join(', ');

const wide = matchMedia('(width >= 768px)');

function isFollowingFeed(url) {
  return url.pathname === '/' && url.searchParams.get('variant') === 'following';
}

function isAlgorithmicHome(url) {
  return url.origin === location.origin && url.pathname === '/' && !isFollowingFeed(url);
}

function isExplorePage() {
  return /^\/explore\/?$/.test(location.pathname);
}

function isBlocked(url) {
  const section = url.pathname.split('/')[1];
  return section === 'reels' || (section === 'explore' && wide.matches) || isAlgorithmicHome(url);
}

function checkUrl() {
  const url = new URL(location.href);
  if (isBlocked(url)) {
    location.replace(FOLLOWING);
    return;
  }
  syncExploreMark();
}

// documentElement can still be null this early in document_start, hence the re-sync on DOM changes.
function syncExploreMark() {
  document.documentElement?.toggleAttribute(EXPLORE_MARK, isExplorePage());
}

let lastHref = location.href;
function onPossibleNavigation() {
  if (location.href === lastHref) return;
  lastHref = location.href;
  checkUrl();
}

function rewriteHomeLinks() {
  for (const a of document.querySelectorAll(HOME_CANDIDATES)) {
    if (isAlgorithmicHome(new URL(a.href))) {
      a.setAttribute(HOME_MARK, '');
      a.setAttribute('href', FOLLOWING);
    }
  }
}

function gridRootOf(tile) {
  let el = tile;
  for (let p = el.parentElement; p && p.tagName !== 'MAIN'; p = p.parentElement) {
    if (![...p.children].every(c => c.matches(TILE) || c.querySelector(TILE))) break;
    el = p;
  }
  return el;
}

function markExploreGrid() {
  if (!isExplorePage() || wide.matches) return;
  for (const tile of document.querySelectorAll(`main :is(${TILE})`)) {
    if (!tile.closest(`[${GRID_MARK}]`)) gridRootOf(tile).setAttribute(GRID_MARK, '');
  }
}

let frameScheduled = false;
function onDomChange() {
  onPossibleNavigation();
  if (frameScheduled) return;
  frameScheduled = true;
  requestAnimationFrame(() => {
    frameScheduled = false;
    syncExploreMark();
    rewriteHomeLinks();
    markExploreGrid();
  });
}

// Capture phase on window runs before Instagram's own router sees the click.
addEventListener('click', e => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a || !(a.hasAttribute(HOME_MARK) || isAlgorithmicHome(new URL(a.href)))) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!isFollowingFeed(new URL(location.href))) location.assign(FOLLOWING);
}, true);

checkUrl();
addEventListener('popstate', onPossibleNavigation);
globalThis.navigation?.addEventListener('currententrychange', onPossibleNavigation);
wide.addEventListener('change', checkUrl);
new MutationObserver(onDomChange).observe(document, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['href'],
});
