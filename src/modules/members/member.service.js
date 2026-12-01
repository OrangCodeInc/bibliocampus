const Member = require('./member.model');
const Loan = require('../loans/loan.model');
const AppError = require('../../shared/errors/AppError');
const { paginate, pageMeta, escapeRegex } = require('../../shared/utils/pagination');

async function list(query) {
  const { page, limit, skip } = paginate(query);
  const filter = {};
  if (query.level) filter.level = query.level;
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ first_name: re }, { last_name: re }, { member_number: re }];
  }
  const [data, total] = await Promise.all([
    Member.find(filter).sort({ last_name: 1 }).skip(skip).limit(limit),
    Member.countDocuments(filter),
  ]);
  return { data, meta: pageMeta({ page, limit }, total) }; // toJSON appliqué par res.json
}

async function findById(id) {
  const member = await Member.findById(id);
  if (!member) throw AppError.notFound('Adhérent introuvable');
  const activeLoans = await Loan.countDocuments({ member_id: member._id, returned_at: null });
  return { ...member.toJSON(), active_loans: activeLoans };
}

async function create(payload) {
  return Member.create(payload);
}

async function update(id, payload) {
  const member = await Member.findByIdAndUpdate(id, payload, { returnDocument: 'after', runValidators: true });
  if (!member) throw AppError.notFound('Adhérent introuvable');
  return member;
}

module.exports = { list, findById, create, update };
