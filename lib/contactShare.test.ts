import { contactsAsText } from './contactShare';

const base = {
  jobTitle: null,
  company: null,
  email: null,
  phone: null,
  linkedinUrl: null,
  note: null,
  followUpDate: null,
  followUpDone: false,
  eventName: null,
};

describe('deljenje kontakata', () => {
  it('piše naslov sa brojem i preskače prazna polja', () => {
    const text = contactsAsText([
      { ...base, fullName: 'Ana Jović', company: 'Atelje', email: 'ana@example.com', note: 'Dizajn', followUpDate: '2026-12-05', eventName: 'THE5' },
      { ...base, fullName: 'Marko Ilić' },
    ]);
    expect(text).toBe(
      'Kontakti iz Skripta (2)\n\nAna Jović\nAtelje\nana@example.com\nBeleška: Dizajn\nFollow-up: 05.12.2026\nTHE5\n\nMarko Ilić',
    );
  });

  it('ne piše datum kad je follow-up već poslat', () => {
    const text = contactsAsText([{ ...base, fullName: 'Ana', followUpDate: '2026-12-05', followUpDone: true }]);
    expect(text).not.toContain('05.12.2026');
  });
});
