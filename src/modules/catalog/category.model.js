const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

// Catégories hiérarchiques : Informatique › Web › JavaScript
// Référence vers le parent (comme parent_id en SQL)
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    parent_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  },
  { toJSON: schemaOptions.toJSON }
);

module.exports = mongoose.model('Category', categorySchema);
