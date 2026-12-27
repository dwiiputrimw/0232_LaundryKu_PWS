const router = require('express').Router();
const ctrl = require('../controllers/pembayaranController');
const auth = require('../middleware/authJwt');
const role = require('../middleware/role');

router.use(auth, role('admin'));
router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;