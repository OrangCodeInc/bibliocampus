const mongoose = require('mongoose');
const schemaOptions = require('../../shared/utils/schemaOptions');

const memberSchema = new mongoose.Schema(
  {
    member_number: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
    first_name: { type: String, required: true, trim: true, maxlength: 80 },
    last_name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 150 },
    phone: { type: String, trim: true, maxlength: 20, default: null },
    level: { type: String, enum: ['L1', 'L2', 'L3', 'M1', 'M2', 'staff'], required: true },
  },
  schemaOptions
);

module.exports = mongoose.model('Member', memberSchema);
