// Made by tools/stamp.mjs. Marks of the big files, for sw.js: marked(address of the file) gives the address to load.
const M = {"city.bin":"017e380e7f","mid.bin":"48a5a657f7","near.bin":"5cf3f3486c","npcs.bin":"9c60cb8133","cosmetics.glb":"497971e824","cosmetics-far.bin":"8e77c7b828","monkey-shop.bin":"b035251466","weapons.glb":"229f133d52","monkey.glb":"59ccc80350","folk.bin":"b8dccbde7c"};
/** Bytes of these files, for the loading screen. */
export const SIZES = {"city.bin":4235016,"mid.bin":4979921,"near.bin":6642729,"npcs.bin":14739513,"cosmetics.glb":9670900,"cosmetics-far.bin":4105220,"monkey-shop.bin":1147745,"weapons.glb":4921948,"monkey.glb":2070204,"folk.bin":3928202};
export const MARKS = M;
export const marked = (url) => { const u = String(url), m = M[u.split('?')[0].split('/').pop()]; return m ? u + (u.includes('?') ? '&' : '?') + 'k=' + m : u; };
