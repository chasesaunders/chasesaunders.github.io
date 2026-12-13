const express = require('express');
const tripsController = require('../controllers/trips');
const authenticationController = require('../controllers/authentication');
const reservationsController = require('../controllers/reservations');
const adminController = require('../controllers/admin');
const { authenticateJWT, loadActiveUser, requireRole } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const router = express.Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });

router.post('/register', authLimiter, authenticationController.register);
router.post('/login', authLimiter, authenticationController.login);
router.post('/auth/register', authLimiter, authenticationController.register);
router.post('/auth/login', authLimiter, authenticationController.login);

router.get('/trips', tripsController.tripsList);
router.get('/trips/:tripCode', tripsController.tripsReadOne);
router.post('/trips', authenticateJWT, loadActiveUser, requireRole('admin'), tripsController.tripsAddOne);
router.put('/trips/:tripCode', authenticateJWT, loadActiveUser, requireRole('admin'), tripsController.tripsUpdateTrip);
router.delete('/trips/:tripCode', authenticateJWT, loadActiveUser, requireRole('admin'), tripsController.tripsDeleteOne);

router.post('/reservations', authenticateJWT, loadActiveUser, requireRole('customer'), reservationsController.createReservation);
router.get('/reservations/mine', authenticateJWT, loadActiveUser, requireRole('customer'), reservationsController.listMyReservations);
router.delete('/reservations/:id', authenticateJWT, loadActiveUser, requireRole('customer'), reservationsController.cancelReservation);

router.get('/admin/customers', authenticateJWT, loadActiveUser, requireRole('admin'), adminController.listCustomers);
router.patch('/admin/customers/:id', authenticateJWT, loadActiveUser, requireRole('admin'), adminController.updateCustomerStatus);

module.exports = router;