import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { cwd } from 'node:process';
import { describe, expect, it } from 'vitest';

// Every page loads whatever src/main.jsx imports directly, however deep. The 3D
// library weighs more than the rest of that together, so only the pages that
// draw with it may bring it, behind an import(). Until 24 Dec 2026 one import in
// MobileTownLock.jsx gave it to every page and held all of them back.

const DIRECT = /^\s*(?:import|export)\s(?:[^'"()]*?\sfrom\s*)?['"]([^'"]+)['"]/gm;
const isFile = (path) => statSync(path, { throwIfNoEntry: false })?.isFile();
const fileOf = (path) => ['', '.js', '.jsx', '/index.js', '/index.jsx'].map((end) => path + end).find(isFile);

/** What a file imports directly, itself or through its own files: { package: file that asks for it } */
const directPackages = (start) => {
  const packages = {};
  const files = new Set([resolve(cwd(), start)]);
  for (const file of files) { // grows while it runs
    if (!/\.jsx?$/.test(file)) continue;
    for (const [, name] of readFileSync(file, 'utf8').matchAll(DIRECT)) {
      if (name.startsWith('.')) files.add(fileOf(resolve(dirname(file), name)) ?? name);
      else packages[name] ??= file.slice(cwd().length + 1);
    }
  }
  return packages;
};

const is3D = (name) => /^(three|@react-three|postprocessing|three-stdlib|maath)(\/|$)/.test(name);

describe('what every page loads at the start', () => {
  it('has no 3D library in it', () => {
    const packages = directPackages('src/main.jsx');
    expect(packages).toHaveProperty('react-router-dom'); // it does follow App.jsx
    expect(Object.entries(packages).filter(([name]) => is3D(name))).toEqual([]);
  });

  it('would notice one in a page of the town', () => {
    expect(Object.keys(directPackages('src/pages/Taman.jsx')).some(is3D)).toBe(true);
  });
});
