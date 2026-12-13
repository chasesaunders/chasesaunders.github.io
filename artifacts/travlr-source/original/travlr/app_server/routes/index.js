const express = require('express');
const router = express.Router();

const mainController = require('../controllers/main');
const travelController = require('../controllers/travel');

/* GET home page. */
router.get('/', mainController.index);

/* GET travel page. */
router.get('/travel', travelController.travel);

module.exports = router;
