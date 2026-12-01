// Remplit la base MongoDB avec les données de démonstration.
// Usage : npm run seed   (ATTENTION : vide d'abord les collections)
const mongoose = require('mongoose');
const data = require('./seed-data');
const Category = require('../modules/catalog/category.model');
const Author = require('../modules/catalog/author.model');
const Book = require('../modules/books/book.model');
const Member = require('../modules/members/member.model');
const Loan = require('../modules/loans/loan.model');
const User = require('../modules/users/user.model');
const { computePenalty } = require('../shared/utils/penalty');

async function seedDatabase() {
  const models = [Category, Author, Book, Member, Loan, User];
  await Promise.all(models.map((m) => m.deleteMany({})));
  await Promise.all(models.map((m) => m.syncIndexes())); // crée les index unique / partiels

  // Table de correspondance « id SQL » -> ObjectId
  const ids = { categories: {}, authors: {}, books: {}, members: {} };

  // Catégories : on crée d'abord les parents (elles sont dans l'ordre dans seed-data)
  for (const c of data.categories) {
    const doc = await Category.create({ name: c.name, parent_id: c.parent ? ids.categories[c.parent] : null });
    ids.categories[c.ref] = doc._id;
  }

  const authors = await Author.insertMany(data.authors.map(({ ref, ...a }) => a));
  data.authors.forEach((a, i) => { ids.authors[a.ref] = authors[i]._id; });

  const books = await Book.insertMany(data.books.map((b) => ({
    isbn: b.isbn,
    title: b.title,
    published_year: b.published_year,
    category_id: ids.categories[b.category],
    author_ids: b.authors.map((ref) => ids.authors[ref]),
    copies: b.copies.map(([barcode, state, acquiredAt]) => ({ barcode, state, acquired_at: new Date(acquiredAt) })),
  })));
  data.books.forEach((b, i) => { ids.books[b.ref] = books[i]._id; });

  const members = await Member.insertMany(data.members.map(({ ref, phone, ...m }) => (phone ? { ...m, phone } : m)));
  data.members.forEach((m, i) => { ids.members[m.ref] = members[i]._id; });

  const bookOfBarcode = (barcode) => books.find((b) => b.copies.some((c) => c.barcode === barcode))._id;
  await Loan.insertMany(data.loans.map(([barcode, memberRef, loanedAt, dueAt, returnedAt]) => {
    const loan = {
      copy_barcode: barcode,
      member_id: ids.members[memberRef],
      book_id: bookOfBarcode(barcode),
      loaned_at: new Date(loanedAt),
      due_at: new Date(`${dueAt}T00:00:00Z`),
      returned_at: returnedAt ? new Date(returnedAt) : null,
    };
    loan.penalty = loan.returned_at ? computePenalty(loan.due_at, loan.returned_at) : 0;
    return loan;
  }));

  await User.insertMany(data.users);
  return ids;
}

module.exports = { seedDatabase };

// Exécuté directement (npm run seed) et non importé par les tests
if (require.main === module) {
  const config = require('../config/env');
  mongoose.connect(config.mongoUri)
    .then(seedDatabase)
    .then(async () => {
      console.log('Base remplie : 10 livres, 15 exemplaires, 7 adhérents, 9 emprunts, 2 comptes');
      await mongoose.disconnect();
    })
    .catch(async (err) => {
      console.error(err);
      await mongoose.disconnect();
      process.exit(1);
    });
}
