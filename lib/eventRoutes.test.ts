import { eventHref, eventRecapHref, eventFinishedHref, eventAgendaHref } from './eventRoutes';

describe('adresa event režima', () => {
  it('otvara početnu kao /e/slug, ne /e/[slug]/index', () => {
    expect(eventHref('the5')).toBe('/e/the5');
    expect(eventHref('the5', 'Šta je rečeno?')).toEqual({
      pathname: '/e/the5',
      params: { ask: 'Šta je rečeno?' },
    });
  });

  it('rekap forsira recap=1, završene i predavanje idu na svoje rute', () => {
    expect(eventRecapHref('the5')).toEqual({ pathname: '/e/the5', params: { recap: '1' } });
    expect(eventFinishedHref('the5')).toEqual({ pathname: '/e/[slug]/finished', params: { slug: 'the5' } });
    expect(eventAgendaHref('the5', 'agenda', 'talk-1')).toEqual({
      pathname: '/e/[slug]/agenda',
      params: { slug: 'the5', session: 'talk-1' },
    });
  });
});
