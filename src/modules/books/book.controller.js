const bookService = require('./book.service');

async function list(req, res) {
  const result = await bookService.list(req.validated.query);
  res.json(result); // { data, meta }
}

async function getOne(req, res) {
  res.json({ data: await bookService.findById(req.params.id) });
}

async function create(req, res) {
  const book = await bookService.create(req.body);
  res.status(201).location(`/api/books/${book.id}`).json({ data: book });
}

async function update(req, res) {
  res.json({ data: await bookService.update(req.params.id, req.body) });
}

async function remove(req, res) {
  await bookService.remove(req.params.id);
  res.status(204).end();
}

async function addCopy(req, res) {
  res.status(201).json({ data: await bookService.addCopy(req.params.id, req.body) });
}

module.exports = { list, getOne, create, update, remove, addCopy };
