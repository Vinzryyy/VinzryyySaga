/** What a film can be written as here (lib/omikujiFilm.js). Small, so a page can ask before it offers one. */

export const FPS = 30;

/** The best H.264 this browser can write, or null. */
export const filmFormat = async () => {
  if (typeof VideoEncoder === 'undefined' || typeof WebGL2RenderingContext === 'undefined') return null;
  const big = !(navigator.deviceMemory < 4);
  const list = [
    ...(big ? ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'].map((codec) => ({ codec, width: 1080, height: 1920, bitrate: 9e6 })) : []),
    ...['avc1.64001f', 'avc1.4d001f', 'avc1.42e01f'].map((codec) => ({ codec, width: 720, height: 1280, bitrate: 5e6 })),
  ];
  for (const f of list) {
    const config = { ...f, framerate: FPS, avc: { format: 'avc' } };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported) return config;
    } catch { /* the next one */ }
  }
  return null;
};
