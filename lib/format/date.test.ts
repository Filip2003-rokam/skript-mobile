import i18n from '../i18n';
import { agendaDayLabel, dayLabel, dueStatus, inDaysLabel, rangeLabel, relativeDue, timeLabel } from './date';

const now = new Date(2026, 11, 15, 12, 0);

afterEach(async () => {
  await i18n.changeLanguage('sr');
});

describe('dayLabel', () => {
  it('piše dan, skraćeni mesec i godinu', () => {
    expect(dayLabel('2026-10-30')).toBe('30. okt 2026');
  });

  it('na engleskom ide bez tačke posle dana', async () => {
    await i18n.changeLanguage('en');
    expect(dayLabel('2026-10-30')).toBe('30 Oct 2026');
  });
});

describe('rangeLabel', () => {
  it('isti mesec spaja dane sa crtom', () => {
    expect(rangeLabel('2027-02-18', 2)).toBe('18–19. feb 2027');
  });

  it('preko meseca ponavlja mesec na oba kraja', () => {
    expect(rangeLabel('2026-10-30', 4)).toBe('30. okt – 2. nov 2026');
  });

  it('jedan dan je dayLabel', () => {
    expect(rangeLabel('2026-10-30', 1)).toBe('30. okt 2026');
    expect(rangeLabel('2026-10-30', null)).toBe('30. okt 2026');
  });

  it('na engleskom isti mesec ide bez tačke', async () => {
    await i18n.changeLanguage('en');
    expect(rangeLabel('2027-02-18', 2)).toBe('18–19 Feb 2027');
    expect(rangeLabel('2026-10-30', 4)).toBe('30 Oct – 2 Nov 2026');
  });
});

describe('relativeDue', () => {
  it('danas, sutra, kasni i budući dan', () => {
    expect(relativeDue('2026-12-15', now)).toBe('Danas');
    expect(relativeDue('2026-12-16', now)).toBe('Sutra');
    expect(relativeDue('2026-12-08', now)).toBe('Kasni 7 dana');
    expect(relativeDue('2026-12-21', now)).toBe('pon 21. dec');
  });

  it('na engleskom menja red i oblike', async () => {
    await i18n.changeLanguage('en');
    expect(relativeDue('2026-12-15', now)).toBe('Today');
    expect(relativeDue('2026-12-16', now)).toBe('Tomorrow');
    expect(relativeDue('2026-12-08', now)).toBe('7 days overdue');
    expect(relativeDue('2026-12-21', now)).toBe('Mon 21 Dec');
  });
});

describe('timeLabel', () => {
  it('dodaje sat posle dana', () => {
    expect(timeLabel(new Date(2027, 1, 17, 10, 30))).toBe('sre 17. feb · 10:30');
  });

  it('na engleskom ide bez tačke', async () => {
    await i18n.changeLanguage('en');
    expect(timeLabel(new Date(2027, 1, 17, 10, 30))).toBe('Wed 17 Feb · 10:30');
  });
});

describe('inDaysLabel i dueStatus', () => {
  it('broji dane do eventa', () => {
    expect(inDaysLabel(1)).toBe('Za 1 dan');
    expect(inDaysLabel(7)).toBe('Za 7 dana');
  });

  it('poslato, kasni i danas', () => {
    expect(dueStatus('2026-12-01', true, now)).toEqual({ tone: 'sent', label: 'Poslato' });
    expect(dueStatus('2026-12-08', false, now)?.tone).toBe('overdue');
    expect(dueStatus('2026-12-15', false, now)?.tone).toBe('today');
    expect(dueStatus('2026-12-21', false, now)?.tone).toBe('soon');
    expect(dueStatus(null, false, now)).toBeNull();
  });
});

describe('agendaDayLabel', () => {
  it('drugi dan eventa piše dan u nedelji i datum', () => {
    expect(agendaDayLabel('2026-10-30', 2)).toBe('sub · 31. okt');
  });

  it('na engleskom kao na webu', async () => {
    await i18n.changeLanguage('en');
    expect(agendaDayLabel('2026-10-30', 1)).toBe('Fri · 30 Oct');
  });

  it('bez datuma eventa ostaje broj dana', () => {
    expect(agendaDayLabel(null, 2)).toBe('Dan 2');
  });
});
