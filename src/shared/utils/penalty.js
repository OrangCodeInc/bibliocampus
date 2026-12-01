// Règles de date et de pénalité de BiblioCampus (fonctions pures, faciles à tester)
const LOAN_DAYS = 14;
const PENALTY_PER_DAY = 100; // FCFA
const MAX_ACTIVE_LOANS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

// Date « calendaire » en UTC (on ignore l'heure). Simplification : le Bénin est en UTC+1.
function toUtcDay(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

// Date de retour prévue : jour de l'emprunt + 14 jours, à minuit UTC
function computeDueDate(loanedAt) {
  return new Date(toUtcDay(loanedAt) + LOAN_DAYS * DAY_MS);
}

// Nombre de jours de retard (0 si rendu à temps ou en avance)
function daysLate(dueAt, returnedAt) {
  return Math.max(0, Math.round((toUtcDay(returnedAt) - toUtcDay(dueAt)) / DAY_MS));
}

function computePenalty(dueAt, returnedAt) {
  return daysLate(dueAt, returnedAt) * PENALTY_PER_DAY;
}

// Date -> '2026-11-24' (format attendu par l'interface JavaScript pour due_at)
function toIsoDay(date) {
  return new Date(date).toISOString().slice(0, 10);
}

module.exports = { LOAN_DAYS, PENALTY_PER_DAY, MAX_ACTIVE_LOANS, toUtcDay, computeDueDate, daysLate, computePenalty, toIsoDay };
