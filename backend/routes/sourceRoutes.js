/**
 * Source Routes
 *
 * Maps HTTP endpoints to source controller methods.
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const {
  getAllSources,
  getSourceById,
  addSource,
  updateSource,
  deleteSource,
} = require('../controllers/sourceController');

router.get('/', asyncHandler(getAllSources));
router.get('/:id', asyncHandler(getSourceById));
router.post('/', asyncHandler(addSource));
router.put('/:id', asyncHandler(updateSource));
router.delete('/:id', asyncHandler(deleteSource));

module.exports = router;
