/** The small ceramic figures of the superstitions (data/omikujiOmens.js), rendered in Blender: id → address. */
const FILES = import.meta.glob('../../assets/omikuji/omen/*.webp', { eager: true, query: '?url', import: 'default' });

export const OMEN_PICTURES = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.match(/([a-z]+)\.webp$/)[1], url]));
