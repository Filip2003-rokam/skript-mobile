import { eventNavInput, guestNavTabs, guestTabActive } from './brandedNav';

const base = { openAccess: false, hasAgenda: true, features: {}, summariesOn: true, ratingsOn: false };

describe('guestNavTabs', () => {
  it('event A, networking sa svim dodacima: početna, agenda, završeno, ljudi, kontakti', () => {
    const tabs = guestNavTabs(eventNavInput({
      access_mode: 'networking',
      features: { summaries: true, qa: true, ratings: true, directory: true, matching: true, contacts: true, voice_notes: true },
    }));
    expect(tabs).toEqual(['home', 'agenda', 'finished', 'people', 'contacts']);
  });

  it('event B, open samo sa beleškama, pitanjima i ocenama: početna, agenda, završeno', () => {
    const tabs = guestNavTabs(eventNavInput({
      access_mode: 'open',
      features: { summaries: true, qa: true, ratings: true },
    }));
    expect(tabs).toEqual(['home', 'agenda', 'finished']);
  });

  it('sakrije Završeno kad su i beleške i ocene ugašene', () => {
    const tabs = guestNavTabs({
      openAccess: false,
      hasAgenda: true,
      features: { summaries: true, directory: true, matching: true },
      summariesOn: false,
      ratingsOn: false,
    });
    expect(tabs).toEqual(['home', 'agenda', 'people', 'contacts']);
  });

  it('ostavi Završeno kad su uključene samo ocene', () => {
    const tabs = guestNavTabs({
      openAccess: false,
      hasAgenda: true,
      features: { summaries: false, directory: false, matching: true },
      summariesOn: false,
      ratingsOn: true,
    });
    expect(tabs).toEqual(['home', 'agenda', 'finished', 'contacts']);
  });

  it('ostavi Završeno i kad su imenik i uparivanje uključeni', () => {
    const tabs = guestNavTabs({
      openAccess: false,
      hasAgenda: true,
      features: { summaries: true, directory: true, matching: true },
      summariesOn: true,
      ratingsOn: false,
    });
    expect(tabs).toEqual(['home', 'agenda', 'finished', 'people', 'contacts']);
  });

  it('ostavi Završeno i kad su imenik i uparivanje ugašeni', () => {
    const tabs = guestNavTabs({
      openAccess: false,
      hasAgenda: true,
      features: { summaries: true, directory: false, matching: false },
      summariesOn: true,
      ratingsOn: false,
    });
    expect(tabs).toEqual(['home', 'agenda', 'finished', 'contacts']);
  });

  it('otvoren event nema Ljude ni Kontakte', () => {
    const tabs = guestNavTabs({
      openAccess: true,
      hasAgenda: false,
      features: { summaries: true, directory: true, matching: true },
      summariesOn: true,
      ratingsOn: false,
    });
    expect(tabs).toEqual(['home', 'agenda', 'finished']);
  });

  it('sakrije Kontakte kad je ta mogućnost ugašena', () => {
    const tabs = guestNavTabs({
      openAccess: false,
      hasAgenda: true,
      features: { summaries: true, directory: true, contacts: false },
      summariesOn: true,
      ratingsOn: false,
    });
    expect(tabs).toEqual(['home', 'agenda', 'finished', 'people']);
  });

  it('rekap je prvi tab, pa agenda', () => {
    expect(guestNavTabs({ ...base, recapHome: true })).toEqual(['recap', 'agenda', 'finished', 'people', 'contacts']);
  });

  it('posetilac rekapa vidi samo rekap i agendu', () => {
    expect(guestNavTabs({ ...base, recapHome: true, recapVisitor: true })).toEqual(['recap', 'agenda']);
  });

  it('otvoren event sa rekapa i dalje vidi Završeno', () => {
    expect(guestNavTabs({ ...base, openAccess: true, recapHome: true, recapVisitor: true })).toEqual(['recap', 'agenda', 'finished']);
  });
});

describe('guestTabActive', () => {
  const slug = 'summit';

  it('početna samo na korenu eventa', () => {
    expect(guestTabActive('/e/summit', slug, 'home')).toBe(true);
    expect(guestTabActive('/e/summit/', slug, 'home')).toBe(true);
    expect(guestTabActive('/e/summit/agenda', slug, 'home')).toBe(false);
  });

  it('rekap na korenu i na /recap', () => {
    expect(guestTabActive('/e/summit', slug, 'recap')).toBe(true);
    expect(guestTabActive('/e/summit/recap', slug, 'recap')).toBe(true);
    expect(guestTabActive('/e/summit/recap/speakers', slug, 'recap')).toBe(true);
  });

  it('ljudi na who, matches i compass', () => {
    expect(guestTabActive('/e/summit/who', slug, 'people')).toBe(true);
    expect(guestTabActive('/e/summit/matches', slug, 'people')).toBe(true);
    expect(guestTabActive('/e/summit/compass', slug, 'people')).toBe(true);
    expect(guestTabActive('/e/summit/agenda', slug, 'people')).toBe(false);
  });

  it('agenda pokriva moj dan, predavanje i prenos', () => {
    expect(guestTabActive('/e/summit/agenda', slug, 'agenda')).toBe(true);
    expect(guestTabActive('/e/summit/my-agenda', slug, 'agenda')).toBe(true);
    expect(guestTabActive('/e/summit/s/session-1', slug, 'agenda')).toBe(true);
    expect(guestTabActive('/e/summit/s/session-1/rate', slug, 'agenda')).toBe(true);
    expect(guestTabActive('/e/summit/live/main', slug, 'agenda')).toBe(true);
  });

  it('završeno na /summaries, kontakti na /contacts', () => {
    expect(guestTabActive('/e/summit/summaries', slug, 'finished')).toBe(true);
    expect(guestTabActive('/e/summit/contacts', slug, 'contacts')).toBe(true);
    expect(guestTabActive('/e/summit/summaries', slug, 'contacts')).toBe(false);
  });
});
