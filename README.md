# IG-unhook

An AI vibecoded browser extension that removes four attention traps from the Instagram website:

- **Reels**: the Reels feed redirects to your Following feed, and the Reels navigation item and profile tab are hidden.
- **Explore**: on wide windows (768 px and up) the Explore page redirects to your Following feed and its navigation item is hidden.
  On narrow windows, where Instagram uses Explore as the way to reach Search, the item stays but
  shows a magnifier icon, and the recommended grid is hidden so only search remains.
- **Algorithmic home feed**: the home page and every link to it lead to the
  chronological Following feed (`/?variant=following`) instead.
- **Stories** (optional, on by default): the Stories tray above the feed and
  Story Highlights on profiles are hidden, and story pages redirect to the
  Following feed.

The only setting is the "Block stories" checkbox in the toolbar popup. It is
stored in the browser's synced extension storage and applies to open tabs
immediately. Everything else is always on; to turn it off, disable or
uninstall the extension.
It makes no network requests and collects no data.

## Install

- Firefox: https://addons.mozilla.org/en-US/firefox/addon/ig-unhook/ (Publishing is WIP)
- Chrome: https://chromewebstore.google.com/detail/ig-unhook/mibccnkpgmgficefhigobdjhcgcapmio

## Use of AI

100% AI vibecoded. I didn't read the code

## Alternatives

- [IGPlus](https://github.com/ptjaworski/igplus-extension)
- [Undistracted](https://undistracted.app/)
