const router = require('express').Router();
const ctrl = require('../controllers/kategoriController');
const auth = require('../middleware/authJwt');
const role = require('../middleware/role');

router.use(auth);
router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/', role('admin'), ctrl.create);
router.put('/:id', role('admin'), ctrl.update);
router.delete('/:id', role('admin'), ctrl.remove);

module.exports = router;