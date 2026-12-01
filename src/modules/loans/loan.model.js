const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

const { ObjectId } = mongoose.Schema.Types;

// Les emprunts sont dans LEUR PROPRE collection (référencés) :
// ils sont nombreux, croissent sans limite (historique) et sont interrogés seuls
// (« tous les retards », « emprunts en cours de tel adhérent »).
const loanSchema = new mongoose.Schema(
  {
    member_id: { type: ObjectId, ref: 'Member', required: true },
    book_id: { type: ObjectId, ref: 'Book', required: true },
    copy_barcode: { type: String, required: true }, // l'exemplaire est imbriqué dans le livre
    loaned_at: { type: Date, required: true },
    due_at: { type: Date, required: true },
    returned_at: { type: Date, default: null },
    penalty: { type: Number, default: 0, min: 0 }, // FCFA, calculée et STOCKÉE au retour
  },
  { toJSON: schemaOptions.toJSON }
);

// Règle « un exemplaire ne peut pas être emprunté deux fois en même temps » garantie PAR LA BASE :
// un seul emprunt non rendu (returned_at null) par code-barres. Protège même si deux requêtes arrivent
// à la même milliseconde (le service vérifie aussi avant, pour donner un message clair).
loanSchema.index(
  { copy_barcode: 1 },
  { unique: true, partialFilterExpression: { returned_at: { $type: 'null' } }, name: 'one_active_loan_per_copy' }
);
loanSchema.index({ member_id: 1, returned_at: 1 });

module.exports = mongoose.model('Loan', loanSchema);
