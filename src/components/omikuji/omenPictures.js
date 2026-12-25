/** The small ceramic figures of the superstitions (data/omikujiOmens.js), rendered in Blender: id → address. */
const byId = (files) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([a-z]+)\.webp$/)[1], url]));

/** On paper, with their shadow. */
export const OMEN_PICTURES = byId(import.meta.glob('../../assets/omikuji/omen/*.webp', { eager: true, query: '?url', import: 'default' }));
/** Cut out, in the light of the table and the shelf. */
export const FIGURE_PICTURES = byId(import.meta.glob('../../assets/omikuji/figure/*.webp', { eager: true, query: '?url', import: 'default' }));
