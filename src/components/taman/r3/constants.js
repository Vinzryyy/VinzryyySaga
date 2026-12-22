/**
 * Konstanta dimensi & palette untuk scene Telaga Harapan (R3).
 * Di-share antar banyak component, jadi diisolasi di sini supaya
 * component file bisa import tanpa bergantung ke order definisi.
 */

// Palet teratai bloom — variasi pink/peach/cream/lavender supaya
// telaga kerasa kayak ladang teratai mekar, bukan stamping.
export const BLOOM_COLORS = [
  '#f4a8c0', // pink
  '#f4c890', // peach
  '#f5e0c0', // warm cream
  '#d4a8e0', // lavender
  '#f48ba0', // dusty rose
  '#f4d870', // sunny yellow
];
// Daun teratai — variasi hijau cerah (siang) untuk match daytime mood
export const LEAF_COLORS = ['#5a8045', '#6e9358', '#4f7438', '#65884d'];

// Wildflower scattered di banks
export const WILDFLOWER_COLORS = [
  '#f4d870', // dandelion yellow
  '#ffffff', // white daisy
  '#e89bb8', // pink wildflower
  '#9bb8e8', // blue wildflower
  '#c89be8', // purple wildflower
  '#f4a570', // soft orange
];
