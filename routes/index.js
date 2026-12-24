const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/kategori', require('./kategoriRoutes'));
router.use('/layanan', require('./layananRoutes'));
router.use('/users', require('./userRoutes'));
module.exports = router;