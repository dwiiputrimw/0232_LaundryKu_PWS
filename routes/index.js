const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/auth', require('./authRoutes'));
router.use('/kategori', require('./kategoriRoutes'));
module.exports = router;