const Book = require('./book.model');
const Category = require('../catalog/category.model');
const Author = require('../catalog/author.model');
const Loan = require('../loans/loan.model');
const AppError = require('../../shared/errors/AppError');
const { toIsoDay } = require('../../shared/utils/penalty');
const { paginate, pageMeta, escapeRegex } = require('../../shared/utils/pagination');

// Codes-barres actuellement empruntés (emprunts non rendus)
async function loanedBarcodes() {
  return new Set(await Loan.distinct('copy_barcode', { returned_at: null }));
}

// Document Mongoose -> JSON « à plat », attendu par l'interface JavaScript :
// category = nom, authors = ["Prénom Nom"], copies_total, available_copies
function toBookSummary(book, loaned) {
  const usable = book.copies.filter((c) => c.state !== 'perdu' && !loaned.has(c.barcode));
  return {
    id: String(book._id),
    isbn: book.isbn,
    title: book.title,
    published_year: book.published_year ?? null,
    category_id: String(book.category_id._id),
    category: book.category_id.name,
    authors: book.author_ids.map((a) => `${a.first_name} ${a.last_name}`),
    copies_total: book.copies.length,
    available_copies: usable.length,
  };
}

function toBookDetail(book, loaned) {
  return {
    ...toBookSummary(book, loaned),
    parent_category: book.category_id.parent_id ? book.category_id.parent_id.name : null,
    author_ids: book.author_ids.map((a) => String(a._id)),
    copies: book.copies.map((c) => ({
      id: String(c._id),
      barcode: c.barcode,
      state: c.state,
      acquired_at: c.acquired_at ? toIsoDay(c.acquired_at) : null,
      available: c.state !== 'perdu' && !loaned.has(c.barcode),
    })),
    created_at: book.created_at,
  };
}

async function checkReferences({ category_id: categoryId, author_ids: authorIds }) {
  if (categoryId && !(await Category.exists({ _id: categoryId }))) {
    throw AppError.badRequest('Catégorie inexistante');
  }
  if (authorIds && authorIds.length > 0) {
    const count = await Author.countDocuments({ _id: { $in: authorIds } });
    if (count !== authorIds.length) throw AppError.badRequest('Un ou plusieurs auteurs inexistants');
  }
}

async function list(query) {
  const { page, limit, skip } = paginate(query);
  const loaned = await loanedBarcodes();
  const filter = {};
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: re }, { isbn: re }];
  }
  if (query.category_id) filter.category_id = query.category_id;
  if (query.available !== undefined) {
    // Un livre est disponible s'il a AU MOINS UN exemplaire non perdu et non emprunté
    const hasFreeCopy = { copies: { $elemMatch: { state: { $ne: 'perdu' }, barcode: { $nin: [...loaned] } } } };
    Object.assign(filter, query.available ? hasFreeCopy : { $nor: [hasFreeCopy] });
  }

  const [books, total] = await Promise.all([
    Book.find(filter)
      .sort({ title: 1 })
      .skip(skip)
      .limit(limit)
      .populate('category_id', 'name')
      .populate('author_ids', 'first_name last_name'),
    Book.countDocuments(filter),
  ]);
  return { data: books.map((b) => toBookSummary(b, loaned)), meta: pageMeta({ page, limit }, total) };
}

async function findById(id) {
  const book = await Book.findById(id)
    .populate({ path: 'category_id', select: 'name parent_id', populate: { path: 'parent_id', select: 'name' } })
    .populate('author_ids', 'first_name last_name');
  if (!book) throw AppError.notFound('Livre introuvable');
  return toBookDetail(book, await loanedBarcodes());
}

async function create(payload) {
  await checkReferences(payload);
  const book = await Book.create(payload); // les noms de champs sont ceux du schéma
  return findById(book._id);
}

async function update(id, payload) {
  await checkReferences(payload);
  const book = await Book.findByIdAndUpdate(id, payload, { returnDocument: 'after', runValidators: true });
  if (!book) throw AppError.notFound('Livre introuvable');
  return findById(book._id);
}

async function remove(id) {
  const book = await Book.findById(id);
  if (!book) throw AppError.notFound('Livre introuvable');
  if (await Loan.exists({ book_id: book._id, returned_at: null })) {
    throw AppError.conflict('Impossible de supprimer : des exemplaires sont en cours d\'emprunt');
  }
  await book.deleteOne();
}

async function addCopy(bookId, copy) {
  const book = await Book.findById(bookId);
  if (!book) throw AppError.notFound('Livre introuvable');
  book.copies.push(copy);
  await book.save(); // l'index unique sur copies.barcode lève 11000 -> 409
  return findById(bookId);
}

module.exports = { list, findById, create, update, remove, addCopy };
