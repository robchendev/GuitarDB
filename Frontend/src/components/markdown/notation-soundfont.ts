let soundFont: Promise<ArrayBuffer> | undefined;

export async function getNotationSoundFont(): Promise<Uint8Array> {
  soundFont ??= import('@coderline/alphatab/soundfont/sonivox.sf3?url')
    .then(async ({ default: url }) => {
      const response = await fetch(url, { mode: 'same-origin' });
      if (!response.ok) throw new Error('Playback audio could not be loaded.');
      const bytes = await response.arrayBuffer();
      if (!bytes.byteLength)
        throw new Error('Playback audio could not be loaded.');
      return bytes;
    })
    .catch((error: unknown) => {
      soundFont = undefined;
      throw error;
    });
  // Each synthesizer may consume or transfer its buffer.
  return new Uint8Array((await soundFont).slice(0));
}
