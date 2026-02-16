import { Request, Response } from 'express';
import prisma from '../config/prisma';

export const createAd = async (req: Request, res: Response) => {
    const { title, description, imageUrl, latitude, longitude, contactName } = req.body;

    try {
        const ad = await prisma.advertisement.create({
            data: {
                title,
                description,
                imageUrl,
                latitude,
                longitude,
                contactName
            }
        });
        res.status(201).json(ad);
    } catch (error) {
        res.status(500).json({ message: 'Error creating advertisement', error });
    }
};

export const getAds = async (req: Request, res: Response) => {
    try {
        const ads = await prisma.advertisement.findMany({
            where: {
                active: true
            }
        });
        res.json(ads);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching advertisements', error });
    }
};
