/**
 * User Routes
 *
 * Maps HTTP endpoints to user controller methods.
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const {
  registerUser,
  getUserById,
  getAllUsers,
  updatePreferences,
  updateFcmToken,
} = require('../controllers/userController');

router.get('/', asyncHandler(getAllUsers));
router.get('/:id', asyncHandler(getUserById));
router.post('/', asyncHandler(registerUser));
router.put('/:id/preferences', asyncHandler(updatePreferences));
router.put('/:id/fcm-token', asyncHandler(updateFcmToken));

module.exports = router;
