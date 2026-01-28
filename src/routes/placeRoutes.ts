import express from 'express';
import { getPlaces, createPlace, toggleFavorite, getMyFavorites, addReview } from '../controllers/placeController';
import { protect, optionalProtect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', optionalProtect, getPlaces);
router.post('/', protect, createPlace);
router.post('/favorite', protect, toggleFavorite);
router.get('/favorites', protect, getMyFavorites);
router.post('/review', protect, addReview);

export default router;
