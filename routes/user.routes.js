const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');

const userController = require('../controllers/user.controller');

router.post('/register', upload.none(), userController.register);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);

module.exports = router;