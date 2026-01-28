import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

export const getPlaces = async (req: Request, res: Response) => {
    try {
        const places = await prisma.place.findMany({
            include: {
                favorites: true,
                reviews: true
            }
        });

        const userId = (req as AuthRequest).user?.id;

        const placesWithRating = places.map(place => {
            const totalRating = place.reviews.reduce((acc, review) => acc + review.rating, 0);
            const averageRating = place.reviews.length > 0 ? totalRating / place.reviews.length : 0;
            const isFavorite = userId ? place.favorites.some(f => f.userId === userId) : false;

            return {
                ...place,
                averageRating,
                reviewCount: place.reviews.length,
                isFavorite
            };
        });

        res.json(placesWithRating);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createPlace = async (req: AuthRequest, res: Response) => {
    const { name, latitude, longitude, description } = req.body;

    if (!req.user) {
        res.status(401).json({ message: 'Not authorized' });
        return;
    }

    try {
        // 1. Check for duplicates (Proximity Check ~10 meters)
        const allPlaces = await prisma.place.findMany({
            select: { id: true, name: true, latitude: true, longitude: true }
        });

        const isDuplicate = allPlaces.find(p => {
            const R = 6371e3; // metres
            const φ1 = p.latitude * Math.PI / 180; // φ, λ in radians
            const φ2 = latitude * Math.PI / 180;
            const Δφ = (latitude - p.latitude) * Math.PI / 180;
            const Δλ = (longitude - p.longitude) * Math.PI / 180;

            const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

            const d = R * c; // in metres
            return d < 10; // 10 meters threshold
        });

        if (isDuplicate) {
            res.status(400).json({
                message: 'This place already exists nearby!',
                placeId: isDuplicate.id
            });
            return;
        }

        const place = await prisma.$transaction(async (prisma) => {
            const newPlace = await prisma.place.create({
                data: {
                    name,
                    latitude,
                    longitude,
                    description,
                    createdBy: req.user.id,
                },
            });

            await prisma.favorite.create({
                data: {
                    userId: req.user.id,
                    placeId: newPlace.id
                }
            });

            return newPlace;
        });

        res.status(201).json(place);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const toggleFavorite = async (req: AuthRequest, res: Response) => {
    const { placeId } = req.body;

    if (!req.user) {
        res.status(401).json({ message: 'Not authorized' });
        return;
    }

    try {
        const existingFavorite = await prisma.favorite.findFirst({
            where: {
                userId: req.user.id,
                placeId: placeId
            }
        });

        if (existingFavorite) {
            await prisma.favorite.delete({
                where: { id: existingFavorite.id }
            });
            res.json({ message: 'Removed from favorites' });
        } else {
            await prisma.favorite.create({
                data: {
                    userId: req.user.id,
                    placeId: placeId
                }
            });
            res.json({ message: 'Added to favorites' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}

export const getMyFavorites = async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        res.status(401).json({ message: 'Not authorized' });
        return;
    }

    try {
        const favorites = await prisma.favorite.findMany({
            where: { userId: req.user.id },
            include: {
                place: {
                    include: {
                        reviews: true
                    }
                }
            }
        });

        const favoritesWithStats = favorites.map(fav => {
            const totalRating = fav.place.reviews.reduce((acc, review) => acc + review.rating, 0);
            const averageRating = fav.place.reviews.length > 0 ? totalRating / fav.place.reviews.length : 0;
            return {
                ...fav,
                place: {
                    ...fav.place,
                    averageRating,
                    reviewCount: fav.place.reviews.length
                }
            };
        });

        res.json(favoritesWithStats);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}

export const addReview = async (req: AuthRequest, res: Response) => {
    const { placeId, rating, comment, addToFavorites } = req.body;

    if (!req.user) {
        res.status(401).json({ message: 'Not authorized' });
        return;
    }

    if (rating < 1 || rating > 5) {
        res.status(400).json({ message: 'Rating must be between 1 and 5' });
        return;
    }

    try {
        const result = await prisma.$transaction(async (prisma) => {
            const review = await prisma.review.create({
                data: {
                    userId: req.user.id,
                    placeId,
                    rating,
                    comment
                }
            });

            if (addToFavorites) {
                const existingFavorite = await prisma.favorite.findFirst({
                    where: { userId: req.user.id, placeId }
                });

                if (!existingFavorite) {
                    await prisma.favorite.create({
                        data: { userId: req.user.id, placeId }
                    });
                }
            }

            return review;
        });

        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}
