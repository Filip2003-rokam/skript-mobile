import { join } from 'node:path';
import { mimeFor, slugOk, storageObject } from './eventAssets';

describe('event assets', () => {
  it('prihvata png i svg, odbija ostalo', () => {
    expect(mimeFor('logo.png')).toBe('image/png');
    expect(mimeFor('cover.SVG')).toBe('image/svg+xml');
    expect(() => mimeFor('hall.webp')).toThrow(/PNG ili SVG/);
  });

  it('smešta fajl u event-assets/<slug>/', () => {
    expect(storageObject('the5', 'logo', join('tmp', 'mark.svg'))).toBe('the5/logo.svg');
    expect(storageObject('founders-week-belgrade', 'cover', 'naslovna.png')).toBe('founders-week-belgrade/cover.png');
  });

  it('proverava slug', () => {
    expect(slugOk('startup-revolution-ai-summit')).toBe(true);
    expect(slugOk('../secret')).toBe(false);
  });
});
