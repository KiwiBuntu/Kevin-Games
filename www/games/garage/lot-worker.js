// Builds garages in the background so the screen never freezes.
importScripts('lot.js?v=51');
onmessage = e => postMessage({ id: e.data.id, puzzle: Lot.generate(e.data.cfg) });
