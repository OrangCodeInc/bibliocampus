const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

// Les auteurs sont RÉFÉRENCÉS par les livres (N:M) : un auteur est partagé par plusieurs livres,
// on ne veut pas recopier son nom dans chaque livre.
const authorSchema = new mongoose.Schema(
  {
    first_name: { type: String, required: true, trim: true, maxlength: 80 },
    last_name: { type: String, required: true, trim: true, maxlength: 80 },
    nationality: { type: String, trim: true, maxlength: 60 },
  },
  { toJSON: schemaOptions.toJSON }
);

module.exports = mongoose.model('Author', authorSchema);
