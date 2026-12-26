/* Tema warna. Semua gambar dan gaya ditulis dengan palet Anggrek; tema lain adalah palet yang sama
   dengan rona digeser di ruang OKLCH, sehingga terang-gelapnya (dan keterbacaan teks) tetap terjaga.
   Setiap kelompok: [rona 0-360, pengali kepekatan, geseran terang]. */
export const TEMA = {
  anggrek: { nama: 'Merah muda anggrek' },
  biru: { nama: 'Biru senja', aksen: [255, 1.5], daun: [225, .75], bunga: [255, .8, -.012], netral: [250, .5] },
  lila: { nama: 'Ungu lila', aksen: [310, 1.5], daun: [145, .6], bunga: [308, .85], netral: [315, .55] },
  terakota: { nama: 'Terakota', aksen: [50, 1.3], daun: [95, .85], bunga: [44, 1.15], netral: [75, 1.1] },
  cokelat: { nama: 'Cokelat moka', aksen: [55, .85], daun: [70, .75], bunga: [58, .6, -.03], netral: [70, 1.05] },
  emas: { nama: 'Emas sampanye', aksen: [85, 1.05], daun: [105, .7], bunga: [84, .95, -.01], netral: [88, 1.1] },
};
export const BAWAAN = 'anggrek';
export const kunciTema = k => Object.hasOwn(TEMA, k) ? k : BAWAAN;

/* Nama variabel CSS untuk warna antarmuka. */
const GAYA = {
  aksen: { g: '#565a38', gh: '#434629', g2: '#3b3a27', ink: '#403d2c', soft: '#69644f' },
  daun: { sage: '#ebe7d9' },
  bunga: { r: '#a04a55', r2: '#8b3f4a', blush: '#f4e0d9', blushl: '#e0bfb5' },
  netral: { paper: '#f6f1e8', senja: '#efe2d6', mist: '#ede6d9', line: '#dcd1be', field: '#9a8f74' },
};
/* Warna yang hanya dipakai di gambar bunga (undangan.js dan gerak.js). */
const GAMBAR = {
  daun: ['#8b9064', '#747a4e', '#b4b88f', '#d9d9bd', '#cfd0ae', '#e8e4d3'],
  bunga: ['#dd9896', '#eebdb7', '#e3a5a1', '#f3cbc4', '#d98c8d', '#edb5af', '#cd7a80', '#bb636c', '#eebfbd', '#f6d8d2', '#ecbcb8',
    '#e6c8bf', '#fff8f4', '#f3d3cc', '#fffaf7', '#f8e2dc', '#f3d6ce', '#fdeee9', '#f4ddd5'],
};

const linear = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4, gamma = x => x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055;
function geser(hex, [rona, pekat, terang = 0]) {
  const [r, g, b] = [1, 3, 5].map(i => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s + terang;
  let C = Math.hypot(1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s) * pekat;
  for (;; C *= .95) {
    const A = C * Math.cos(rona * Math.PI / 180), B = C * Math.sin(rona * Math.PI / 180);
    const x = (L + .3963377774 * A + .2158037573 * B) ** 3, y = (L - .1055613458 * A - .0638541728 * B) ** 3, z = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    const v = [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
    // Warna di luar jangkauan layar dikurangi kepekatannya, bukan dipotong, supaya ronanya tidak berubah.
    if (C < .002 || v.every(n => n > -.001 && n < 1.001)) return '#' + v.map(n => Math.round(gamma(Math.min(1, Math.max(0, n))) * 255).toString(16).padStart(2, '0')).join('');
  }
}

const jadi = {};
/* { gaya: {g: '#...'}, gambar: {'#warna anggrek': '#warna tema'} } */
export function warnaTema(kunci) {
  const k = kunciTema(kunci), t = TEMA[k];
  return jadi[k] ??= {
    gaya: Object.fromEntries(Object.entries(GAYA).flatMap(([kel, w]) => Object.entries(w).map(([n, c]) => [n, t[kel] ? geser(c, t[kel]) : c]))),
    gambar: Object.fromEntries(Object.entries(GAMBAR).flatMap(([kel, w]) => t[kel] ? w.map(c => [c, geser(c, t[kel])]) : [])),
  };
}
/* Untuk pilihan di panel: nama dan beberapa warna contoh. */
export const daftarTema = () => Object.entries(TEMA).map(([kunci, { nama }]) => {
  const { gaya, gambar } = warnaTema(kunci), w = c => gambar[c] || c;
  return { kunci, nama, latar: gaya.paper, tepi: gaya.senja, bunga: [w('#dd9896'), w('#f3cbc4'), w('#cd7a80')], daun: w('#8b9064'), aksen: gaya.g };
});
