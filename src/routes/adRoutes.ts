import { Router } from 'express';
import { createAd, getAds } from '../controllers/adController';

const router = Router();

router.post('/', createAd);
router.get('/', getAds);

export default router;
