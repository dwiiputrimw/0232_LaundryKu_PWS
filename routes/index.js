const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/kategori', require('./kategoriRoutes'));
router.use('/layanan', require('./layananRoutes'));
module.exports = router;