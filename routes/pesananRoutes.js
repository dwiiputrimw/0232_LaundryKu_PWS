const router = require('express').Router();
const ctrl = require('../controllers/pesananController');
const auth = require('../middleware/authJwt');
const role = require('../middleware/role');

router.use(auth);
router.post('/', role('customer'), ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.put('/:id', role('admin'), ctrl.update);
router.delete('/:id', role('admin'), ctrl.remove);

module.exports = router;