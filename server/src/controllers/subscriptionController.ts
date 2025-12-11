import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// --- Subscription Plans ---

export const getPlans = async (req: Request, res: Response): Promise<void> => {
    try {
        const plans = await prisma.subscriptionPlan.findMany({ where: { isActive: true } });
        res.json(plans);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createPlan = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, description, price, interval, features, systemName } = req.body;
        const plan = await prisma.subscriptionPlan.create({
            data: { name, description, price, interval, features, systemName }
        });
        res.status(201).json(plan);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

// --- Addons ---

export const getAddons = async (req: Request, res: Response): Promise<void> => {
    try {
        const addons = await prisma.addon.findMany({ where: { isActive: true } });
        res.json(addons);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createAddon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, description, price, features, systemName } = req.body;
        const addon = await prisma.addon.create({
            data: { name, description, price, features, systemName }
        });
        res.status(201).json(addon);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updatePlan = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, description, price, interval, features, systemName } = req.body;
        const plan = await prisma.subscriptionPlan.update({
            where: { id },
            data: { name, description, price, interval, features, systemName }
        });
        res.json(plan);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const deletePlan = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        await prisma.subscriptionPlan.update({
            where: { id },
            data: { isActive: false }
        });
        res.json({ message: 'Plan deactivated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updateAddon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, description, price, features, systemName } = req.body;
        const addon = await prisma.addon.update({
            where: { id },
            data: { name, description, price, features, systemName }
        });
        res.json(addon);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const deleteAddon = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        await prisma.addon.update({
            where: { id },
            data: { isActive: false }
        });
        res.json({ message: 'Addon deactivated' });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
