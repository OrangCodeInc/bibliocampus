const memberService = require('./member.service');

async function list(req, res) {
  res.json(await memberService.list(req.validated.query));
}

async function getOne(req, res) {
  res.json({ data: await memberService.findById(req.params.id) });
}

async function create(req, res) {
  const member = await memberService.create(req.body);
  res.status(201).json({ data: member });
}

async function update(req, res) {
  res.json({ data: await memberService.update(req.params.id, req.body) });
}

module.exports = { list, getOne, create, update };
