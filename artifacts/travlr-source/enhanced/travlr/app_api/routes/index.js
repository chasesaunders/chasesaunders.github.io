const express = require('express');
const tripsController = require('../controllers/trips');
const authenticationController = require('../controllers/authentication');
const reservationsController = require('../controllers/reservations');
const adminController = require('../controllers/admin');
const { authenticateJWT, loadActiveUser, requireRole } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');
const {
  validateCustomerStatusPayload,
  validateLoginPayload,
  validateObjectId,
  validateRegistrationPayload,
  validateRequest,
  validateReservationPayload,
  validateRecommendationsQuery,
  validateTripCode,
  validateTripListQuery,
  validateTripPayload,
} = require('../middleware/validate-request');

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

router.post(
  '/register',
  authLimiter,
  validateRequest('body', validateRegistrationPayload),
  authenticationController.register,
);
router.post(
  '/login',
  authLimiter,
  validateRequest('body', validateLoginPayload),
  authenticationController.login,
);
router.post(
  '/auth/register',
  authLimiter,
  validateRequest('body', validateRegistrationPayload),
  authenticationController.register,
);
router.post(
  '/auth/login',
  authLimiter,
  validateRequest('body', validateLoginPayload),
  authenticationController.login,
);

router.get('/trips', validateRequest('query', validateTripListQuery), tripsController.tripsList);
router.get(
  '/trips/recommendations',
  validateRequest('query', validateRecommendationsQuery),
  tripsController.tripsRecommend,
);
router.get(
  '/trips/:tripCode',
  validateRequest('params', validateTripCode),
  tripsController.tripsReadOne,
);
router.post(
  '/trips',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  validateRequest('body', validateTripPayload),
  tripsController.tripsAddOne,
);
router.put(
  '/trips/:tripCode',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  validateRequest('params', validateTripCode),
  validateRequest('body', validateTripPayload),
  tripsController.tripsUpdateTrip,
);
router.delete(
  '/trips/:tripCode',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  validateRequest('params', validateTripCode),
  tripsController.tripsDeleteOne,
);
router.post(
  '/reservations',
  authenticateJWT,
  loadActiveUser,
  requireRole('customer'),
  validateRequest('body', validateReservationPayload),
  reservationsController.createReservation,
);
router.get(
  '/reservations/mine',
  authenticateJWT,
  loadActiveUser,
  requireRole('customer'),
  reservationsController.listMyReservations,
);
router.delete(
  '/reservations/:id',
  authenticateJWT,
  loadActiveUser,
  requireRole('customer'),
  validateRequest('params', validateObjectId),
  reservationsController.cancelReservation,
);

router.get(
  '/admin/customers',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  adminController.listCustomers,
);
router.get(
  '/admin/reports/trips-by-resort',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  adminController.tripsByResort,
);
router.patch(
  '/admin/customers/:id',
  authenticateJWT,
  loadActiveUser,
  requireRole('admin'),
  validateRequest('params', validateObjectId),
  validateRequest('body', validateCustomerStatusPayload),
  adminController.updateCustomerStatus,
);

module.exports = router;
