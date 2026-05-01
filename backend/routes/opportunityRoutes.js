/**
 * Opportunity Routes
 *
 * Maps HTTP endpoints to opportunity controller methods.
 * Includes verification and rejection endpoints.
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const {
  getAllOpportunities,
  getOpportunityById,
  verifyOpportunity,
  rejectOpportunity,
  deleteOpportunity,
} = require('../controllers/opportunityController');

router.get('/', asyncHandler(getAllOpportunities));
router.get('/:id', asyncHandler(getOpportunityById));
router.patch('/:id/verify', asyncHandler(verifyOpportunity));
router.patch('/:id/reject', asyncHandler(rejectOpportunity));
router.delete('/:id', asyncHandler(deleteOpportunity));

module.exports = router;
