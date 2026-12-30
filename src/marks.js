// Made by tools/stamp.mjs. Marks of the big files, for sw.js: marked(address of the file) gives the address to load.
const M = {"city.bin":"58000daa96","near.bin":"5cf3f3486c","npcs.bin":"9c60cb8133","cosmetics.glb":"497971e824","cosmetics-far.bin":"8e77c7b828","monkey-shop.bin":"b035251466","weapons.glb":"229f133d52","monkey.glb":"59ccc80350","folk.bin":"b8dccbde7c"};
export const MARKS = M;
export const marked = (url) => { const u = String(url), m = M[u.split('?')[0].split('/').pop()]; return m ? u + (u.includes('?') ? '&' : '?') + 'k=' + m : u; };
