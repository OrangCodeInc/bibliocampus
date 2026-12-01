const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

// Comptes du back-office (table users en SQL)
const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false -> jamais renvoyé par find() sauf si on le demande avec .select('+password_hash')
    password_hash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'librarian'], default: 'librarian' },
  },
  schemaOptions
);

module.exports = mongoose.model('User', userSchema);
