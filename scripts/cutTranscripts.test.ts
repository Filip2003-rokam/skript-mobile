import { segmentsInWindow, type CutPart, type TalkWindow } from './cutTranscripts';

const window: TalkWindow = {
  startMs: Date.parse('2026-10-30T10:00:00.000Z'),
  endMs: Date.parse('2026-10-30T10:10:00.000Z'),
};

function part(sala: string, id: string, started: string, segments: CutPart['segments'], ended: string | null = null): CutPart {
  return { sala, recordingId: id, recordedStartedAt: started, recordedEndedAt: ended, durationSec: 600, segments };
}

describe('sečenje transkripta po prozoru sale', () => {
  it('uzima samo tu salu, spaja istog govornika i ostavlja segment na kraju prozora napolju', () => {
    const parts = [
      part('Pulse Stage', 'a1', '2026-10-30T10:00:00.000Z', [
        { speaker: 'speaker_0', start: 0, end: 30, text: 'Dobro došli' },
        { speaker: 'speaker_0', start: 30, end: 50, text: 'počinjemo' },
        { speaker: 'speaker_1', start: 600, end: 620, text: 'posle prozora' },
      ]),
      part('Pulse Stage', 'a2', '2026-10-30T10:05:00.000Z', [
        { speaker: 'speaker_0', start: 0, end: 20, text: 'nastavak sa druge trake' },
      ], '2026-10-30T10:15:00.000Z'),
      part('Edge Stage', 'b1', '2026-10-30T10:00:00.000Z', [
        { speaker: 'speaker_0', start: 0, end: 40, text: 'druga sala' },
      ]),
    ];

    const rows = segmentsInWindow(parts, 'Pulse Stage', window, ['Ana', 'Bojan']);

    expect(rows.map((row) => row.text)).toEqual(['Dobro došli počinjemo', 'nastavak sa druge trake']);
    expect(rows[0].speaker).toBe('Ana');
    expect(rows[0].start).toBe('2026-10-30T10:00:00.000Z');
    expect(rows[1].start).toBe('2026-10-30T10:05:00.000Z');
    expect(rows.some((row) => row.text.includes('druga sala') || row.text.includes('posle'))).toBe(false);
  });
});
