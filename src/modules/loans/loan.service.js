const Loan = require('./loan.model');
const Book = require('../books/book.model');
const Member = require('../members/member.model');
const AppError = require('../../shared/errors/AppError');
const clock = require('../../shared/utils/clock');
const { paginate, pageMeta } = require('../../shared/utils/pagination');
const { MAX_ACTIVE_LOANS, computeDueDate, computePenalty, toUtcDay, toIsoDay } = require('../../shared/utils/penalty');

// JSON « à plat » (noms de type SQL, due_at au format '2026-11-24')
function toLoan(loan) {
  return {
    id: String(loan._id),
    book_id: String(loan.book_id._id),
    member_id: String(loan.member_id._id),
    copy_barcode: loan.copy_barcode,
    loaned_at: loan.loaned_at,
    due_at: toIsoDay(loan.due_at),
    returned_at: loan.returned_at,
    // en cours : pénalité « si rendu aujourd'hui » ; rendu : pénalité stockée
    penalty: loan.returned_at ? loan.penalty : computePenalty(loan.due_at, clock.now()),
    book_title: loan.book_id.title,
    member_name: `${loan.member_id.first_name} ${loan.member_id.last_name}`,
  };
}

const withRelations = (query) =>
  query.populate('member_id', 'first_name last_name').populate('book_id', 'title');

async function list(query) {
  const { page, limit, skip } = paginate(query);
  const filter = {};
  if (query.member_id) filter.member_id = query.member_id;
  if (query.status === 'active') filter.returned_at = null;
  if (query.status === 'returned') filter.returned_at = { $ne: null };
  if (query.status === 'late') {
    filter.returned_at = null;
    filter.due_at = { $lt: new Date(toUtcDay(clock.now())) }; // date prévue dépassée
  }

  const [loans, total] = await Promise.all([
    withRelations(Loan.find(filter).sort({ loaned_at: -1 }).skip(skip).limit(limit)),
    Loan.countDocuments(filter),
  ]);
  return { data: loans.map(toLoan), meta: pageMeta({ page, limit }, total) };
}

async function findById(id) {
  const loan = await withRelations(Loan.findById(id));
  if (!loan) throw AppError.notFound('Emprunt introuvable');
  return toLoan(loan);
}

// Trouve le livre et l'exemplaire demandés (par code-barres ou « un exemplaire libre de ce livre »)
async function findCopy({ barcode, book_id: bookId }) {
  if (barcode) {
    const book = await Book.findOne({ 'copies.barcode': barcode });
    if (!book) throw AppError.notFound(`Exemplaire ${barcode} introuvable`);
    return { book, copy: book.copies.find((c) => c.barcode === barcode) };
  }
  const book = await Book.findById(bookId);
  if (!book) throw AppError.notFound('Livre introuvable');
  const loaned = new Set(await Loan.distinct('copy_barcode', { returned_at: null }));
  const copy = book.copies.find((c) => c.state !== 'perdu' && !loaned.has(c.barcode));
  if (!copy) throw AppError.conflict(`Plus aucun exemplaire disponible pour « ${book.title} »`);
  return { book, copy };
}

// Règles métier d'un emprunt (dans cet ordre, pour des messages clairs)
async function create(payload) {
  const member = await Member.findById(payload.member_id);
  if (!member) throw AppError.notFound('Adhérent introuvable');

  const { book, copy } = await findCopy(payload);
  if (copy.state === 'perdu') throw AppError.conflict(`L'exemplaire ${copy.barcode} est déclaré perdu`);

  if (await Loan.exists({ copy_barcode: copy.barcode, returned_at: null })) {
    throw AppError.conflict(`L'exemplaire ${copy.barcode} est déjà emprunté`);
  }

  const active = await Loan.countDocuments({ member_id: member._id, returned_at: null });
  if (active >= MAX_ACTIVE_LOANS) {
    throw AppError.conflict(`Limite atteinte : ${MAX_ACTIVE_LOANS} emprunts en cours maximum`);
  }

  const loanedAt = clock.now();
  // Si deux requêtes passent les vérifications en même temps, l'index unique
  // « one_active_loan_per_copy » refuse la seconde (erreur 11000 -> 409 dans errorHandler).
  const loan = await Loan.create({
    member_id: member._id,
    book_id: book._id,
    copy_barcode: copy.barcode,
    loaned_at: loanedAt,
    due_at: computeDueDate(loanedAt),
  });
  return findById(loan._id);
}

async function returnLoan(id) {
  const loan = await Loan.findById(id);
  if (!loan) throw AppError.notFound('Emprunt introuvable');
  if (loan.returned_at) throw AppError.conflict('Cet emprunt a déjà été rendu');

  loan.returned_at = clock.now();
  loan.penalty = computePenalty(loan.due_at, loan.returned_at); // 100 FCFA par jour de retard
  await loan.save();
  return findById(loan._id);
}

module.exports = { list, findById, create, returnLoan };
