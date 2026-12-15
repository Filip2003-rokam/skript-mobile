import { accentSoftColor, contrastOnWhiteHex, normalizeHex, onAccentColor, readableBrandInk } from './color';

describe('boja teksta na boji eventa', () => {
  it('svetla boja dobija taman tekst, tamna beo', () => {
    expect(onAccentColor('#FFE14D')).toBe('#1a1830');
    expect(onAccentColor('#4b2a8c')).toBe('#ffffff');
  });

  it('bledu boju potamni dok tekst na beloj ne bude čitljiv', () => {
    const ink = readableBrandInk('#FFE14D');
    expect(ink).not.toBe('#ffe14d');
    expect(contrastOnWhiteHex(ink)).toBeGreaterThanOrEqual(4.5);
  });

  it('tamnu boju ostavi kakva je, jer se već čita na beloj', () => {
    expect(readableBrandInk('#4b2a8c')).toBe('#4b2a8c');
    expect(contrastOnWhiteHex('#4b2a8c')).toBeGreaterThanOrEqual(4.5);
  });

  it('nevažeći hex nije boja, a meka podloga prati accent', () => {
    expect(normalizeHex('nije')).toBeNull();
    expect(normalizeHex('#4B2')).toBe('#44bb22');
    expect(accentSoftColor('#4b2a8c')).toBe('rgba(75,42,140,0.14)');
  });
});
