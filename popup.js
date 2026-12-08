'use strict';

const api = globalThis.browser ?? chrome;
const checkbox = document.getElementById('block-stories');

api.storage.sync.get('blockStories').then(items => {
  checkbox.checked = items.blockStories !== false;
  checkbox.disabled = false;
});
checkbox.addEventListener('change', () => api.storage.sync.set({ blockStories: checkbox.checked }));
