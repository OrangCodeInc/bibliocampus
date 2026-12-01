// Routeur principal : un préfixe par module
const express = require('express');

const router = express.Router();

router.use('/auth', require('./modules/auth/auth.routes'));
router.use('/books', require('./modules/books/book.routes'));
router.use('/members', require('./modules/members/member.routes'));
router.use('/loans', require('./modules/loans/loan.routes'));

module.exports = router;
