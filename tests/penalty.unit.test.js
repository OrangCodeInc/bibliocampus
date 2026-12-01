// Tests UNITAIRES : fonctions pures, pas de base, pas de HTTP
const { computeDueDate, daysLate, computePenalty } = require('../src/shared/utils/penalty');

describe('Règles de dates et pénalités', () => {
  test('la date de retour prévue est 14 jours après l\'emprunt', () => {
    const due = computeDueDate(new Date('2026-11-10T15:45:00Z'));
    expect(due.toISOString()).toBe('2026-11-24T00:00:00.000Z');
  });

  test('rendu le jour prévu : 0 FCFA', () => {
    expect(computePenalty('2026-11-03', new Date('2026-11-03T18:00:00Z'))).toBe(0);
  });

  test('rendu en avance : 0 FCFA (jamais de pénalité négative)', () => {
    expect(daysLate('2026-11-03', new Date('2026-10-30T10:00:00Z'))).toBe(0);
  });

  test.each([
    ['2026-11-04T08:00:00Z', 100],
    ['2026-11-10T10:00:00Z', 700],
    ['2026-12-03T10:00:00Z', 3000],
  ])('rendu le %s : %i FCFA', (returnedAt, expected) => {
    expect(computePenalty(new Date('2026-11-03T00:00:00Z'), new Date(returnedAt))).toBe(expected);
  });
});
