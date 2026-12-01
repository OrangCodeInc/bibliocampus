const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

const { ObjectId } = mongoose.Schema.Types;

// Les exemplaires sont IMBRIQUÉS dans le livre :
// - peu nombreux par livre (quelques-uns, rarement plus de 50 -> ~4 Ko),
// - toujours affichés avec le livre,
// - n'existent pas sans lui (ON DELETE CASCADE en SQL).
const copySchema = new mongoose.Schema(
  {
    barcode: { type: String, required: true, trim: true, maxlength: 20 },
    state: { type: String, enum: ['neuf', 'bon', 'abime', 'perdu'], default: 'neuf' },
    acquired_at: { type: Date },
  },
  { toJSON: schemaOptions.toJSON } // chaque exemplaire garde son propre _id (exposé comme id)
);

const bookSchema = new mongoose.Schema(
  {
    isbn: { type: String, required: true, unique: true, trim: true, maxlength: 17 },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    published_year: { type: Number, min: 1400, max: 2100 },
    category_id: { type: ObjectId, ref: 'Category', required: true }, // N:1 référencé
    author_ids: [{ type: ObjectId, ref: 'Author' }],                  // N:M référencé côté livre
    copies: [copySchema],                                             // 1:N imbriqué
  },
  schemaOptions
);

// Un code-barres est unique dans TOUTE la bibliothèque (index sur le tableau imbriqué).
// partialFilterExpression : les livres sans exemplaire ne sont pas indexés (sinon conflit sur « vide »).
bookSchema.index(
  { 'copies.barcode': 1 },
  { unique: true, partialFilterExpression: { 'copies.barcode': { $exists: true } } }
);
bookSchema.index({ title: 1 });

module.exports = mongoose.model('Book', bookSchema);
