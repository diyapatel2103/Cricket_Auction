const express = require('express');
const router = express.Router();
const spectatorController = require('../controllers/spectatorController');

router.post('/signup', spectatorController.signup);
router.post('/login', spectatorController.login);

module.exports = router;
