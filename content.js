'use strict';

const FOLLOWING = '/?variant=following';
const HOME_MARK = 'data-ig-unhook-home';
const EXPLORE_MARK = 'data-ig-unhook-explore';
const GRID_MARK = 'data-ig-unhook-grid';
const STORIES_MODE = 'data-ig-unhook-stories';
const STORIES_PAGE_MARK = 'data-ig-unhook-stories-page';
const STORIES_UI_MARK = 'data-ig-unhook-stories-ui';
const TILE = 'a[href*="/p/"], a[href*="/reel/"]';
const STORY_LINK = 'a[href^="/stories/"]';
const STORY_BOUNDARY = `header, [role="tablist"], article, ${TILE}`;
const HOME_CANDIDATES = [
  'a[href="/"]',
  'a[href^="/?"]',
  'a[href="https://www.instagram.com/"]',
  'a[href^="https://www.instagram.com/?"]',
].join(', ');

const api = globalThis.browser ?? chrome;
const wide = matchMedia('(width >= 768px)');
let blockStories;

function isFollowingFeed(url) {
  return url.pathname === '/' && url.searchParams.get('variant') === 'following';
}

function isAlgorithmicHome(url) {
  return url.origin === location.origin && url.pathname === '/' && !isFollowingFeed(url);
}

function sectionOf(url) {
  return url.pathname.split('/')[1];
}

function isExplorePage() {
  return /^\/explore(\/search)?\/?$/.test(location.pathname);
}

function isBlocked(url) {
  const section = sectionOf(url);
  return section === 'reels' ||
    (section === 'explore' && wide.matches) ||
    (section === 'stories' && blockStories === true) ||
    isAlgorithmicHome(url);
}

function checkUrl() {
  syncMarks();
  if (isBlocked(new URL(location.href))) location.replace(FOLLOWING);
}

// documentElement can still be null this early in document_start, hence the re-sync on DOM changes.
function syncMarks() {
  const root = document.documentElement;
  if (!root) return;
  root.toggleAttribute(EXPLORE_MARK, isExplorePage());
  root.toggleAttribute(STORIES_PAGE_MARK, sectionOf(location) === 'stories');
  if (blockStories === undefined) root.removeAttribute(STORIES_MODE);
  else root.setAttribute(STORIES_MODE, blockStories ? 'block' : 'allow');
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

function commonAncestor(nodes) {
  let el = nodes[0];
  while (el && !nodes.every(n => el.contains(n))) el = el.parentElement;
  return el;
}

// Before the boundary content (posts, profile header) renders, the outermost wrapper may be the whole page column.
function markStoryGroup(main, nodes, boundary) {
  if (!main.querySelector(boundary)) return;
  let el = commonAncestor(nodes);
  if (!el || el === main || el.querySelector(boundary)) return;
  while (el.parentElement !== main && !el.parentElement.querySelector(boundary)) el = el.parentElement;
  el.setAttribute(STORIES_UI_MARK, '');
}

function markStoryUi() {
  const main = document.querySelector('main');
  if (!main) return;
  for (const el of main.querySelectorAll(`[${STORIES_UI_MARK}]`)) {
    if (el.querySelector(STORY_BOUNDARY)) el.removeAttribute(STORIES_UI_MARK);
  }
  if (blockStories === false) return;
  if (isFollowingFeed(new URL(location.href))) {
    const firstPost = main.querySelector('article');
    const tray = [...main.querySelectorAll(`${STORY_LINK}, canvas`)].filter(n =>
      !n.closest('article') &&
      (!firstPost || firstPost.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_PRECEDING));
    markStoryGroup(main, tray, 'article');
  }
  const highlights = [...main.querySelectorAll('a[href^="/stories/highlights/"]')];
  markStoryGroup(main, highlights, STORY_BOUNDARY);
}

let frameScheduled = false;
function scheduleFrame() {
  if (frameScheduled) return;
  frameScheduled = true;
  requestAnimationFrame(() => {
    frameScheduled = false;
    syncMarks();
    rewriteHomeLinks();
    markExploreGrid();
    markStoryUi();
  });
}

function onDomChange() {
  onPossibleNavigation();
  scheduleFrame();
}

function applyBlockStories(value) {
  blockStories = value !== false;
  checkUrl();
  scheduleFrame();
}

// Capture phase on window runs before Instagram's own router sees the click.
addEventListener('click', e => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]');
  if (!a) return;
  if (blockStories === true && a.matches(STORY_LINK)) {
    e.preventDefault();
    e.stopImmediatePropagation();
    return;
  }
  if (!(a.hasAttribute(HOME_MARK) || isAlgorithmicHome(new URL(a.href)))) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!isFollowingFeed(new URL(location.href))) location.assign(FOLLOWING);
}, true);

checkUrl();
api.storage.sync.get('blockStories').then(
  items => applyBlockStories(items.blockStories),
  () => applyBlockStories(true),
);
api.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && 'blockStories' in changes) applyBlockStories(changes.blockStories.newValue);
});
addEventListener('popstate', onPossibleNavigation);
globalThis.navigation?.addEventListener('currententrychange', onPossibleNavigation);
wide.addEventListener('change', checkUrl);
new MutationObserver(onDomChange).observe(document, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['href'],
});
