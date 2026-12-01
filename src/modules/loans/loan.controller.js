const loanService = require('./loan.service');

async function list(req, res) {
  res.json(await loanService.list(req.validated.query));
}

async function getOne(req, res) {
  res.json({ data: await loanService.findById(req.params.id) });
}

async function create(req, res) {
  const loan = await loanService.create(req.body);
  res.status(201).json({ data: loan });
}

async function returnLoan(req, res) {
  res.json({ data: await loanService.returnLoan(req.params.id) });
}

module.exports = { list, getOne, create, returnLoan };
