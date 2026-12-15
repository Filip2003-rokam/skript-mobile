import { guestMatchingOn, homeLayoutOf, isFeatureEnabled, withHomeLayout } from './eventFeatures';

describe('guest matching', () => {
  it('uključen je na networking eventu, a ugašen kad je matching ili open', () => {
    expect(guestMatchingOn({}, 'networking')).toBe(true);
    expect(guestMatchingOn({}, undefined)).toBe(true);
    expect(guestMatchingOn({ matching: false }, 'networking')).toBe(false);
    expect(guestMatchingOn({ matching: true }, 'open')).toBe(false);
    expect(guestMatchingOn({}, 'open')).toBe(false);
  });
});

describe('isFeatureEnabled uz access_mode open', () => {
  it('gasi imenik, uparivanje i kontakte i kad je features prazan', () => {
    expect(isFeatureEnabled({}, 'directory', 'open')).toBe(false);
    expect(isFeatureEnabled({}, 'matching', 'open')).toBe(false);
    expect(isFeatureEnabled({}, 'contacts', 'open')).toBe(false);
  });

  it('gasi ih i kad su u features izričito uključeni', () => {
    const features = { directory: true, matching: true, contacts: true };
    expect(isFeatureEnabled(features, 'directory', 'open')).toBe(false);
    expect(isFeatureEnabled(features, 'matching', 'open')).toBe(false);
    expect(isFeatureEnabled(features, 'contacts', 'open')).toBe(false);
  });

  it('ostavlja ih na networking eventu sa praznim features', () => {
    expect(isFeatureEnabled({}, 'directory', 'networking')).toBe(true);
    expect(isFeatureEnabled({}, 'matching', 'networking')).toBe(true);
    expect(isFeatureEnabled({}, 'contacts', 'networking')).toBe(true);
  });

  it('ne gasi ostale dodatke na open eventu', () => {
    expect(isFeatureEnabled({}, 'qa', 'open')).toBe(true);
    expect(isFeatureEnabled({}, 'ratings', 'open')).toBe(true);
  });

  it('glasovne beleške su ugašene dok ih organizator ne uključi, pa i na open', () => {
    expect(isFeatureEnabled({}, 'voice_notes')).toBe(false);
    expect(isFeatureEnabled({}, 'voice_notes', 'networking')).toBe(false);
    expect(isFeatureEnabled({ voice_notes: false }, 'voice_notes', 'networking')).toBe(false);
    expect(isFeatureEnabled({ voice_notes: 'true' }, 'voice_notes', 'networking')).toBe(false);
    expect(isFeatureEnabled({ voice_notes: true }, 'voice_notes', 'networking')).toBe(true);
    expect(isFeatureEnabled({ voice_notes: true }, 'voice_notes', 'open')).toBe(false);
    expect(isFeatureEnabled({}, 'summaries', 'networking')).toBe(false);
    expect(isFeatureEnabled({}, 'stats_public', 'networking')).toBe(false);
    expect(isFeatureEnabled({}, 'qa', 'networking')).toBe(true);
  });
});

describe('home layout', () => {
  it('ostaje klasičan dok chat nije izabran i dok beleške nisu uključene', () => {
    expect(homeLayoutOf(null)).toBe('classic');
    expect(homeLayoutOf({})).toBe('classic');
    expect(homeLayoutOf({ home_layout: 'chat' })).toBe('classic');
    expect(homeLayoutOf({ home_layout: 'chat', summaries: true, event_chat: false })).toBe('classic');
    expect(homeLayoutOf({ home_layout: 'chat', summaries: true })).toBe('chat');
  });

  it('menja samo ključ rasporeda', () => {
    expect(withHomeLayout({ summaries: true, matching: false }, 'chat')).toEqual({
      summaries: true,
      matching: false,
      home_layout: 'chat',
    });
  });
});
