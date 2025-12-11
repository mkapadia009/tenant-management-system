import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getInstances = async (req: Request, res: Response): Promise<void> => {
    try {
        const instances = await prisma.instance.findMany({
            include: { client: true }
        });
        res.json(instances);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const createInstance = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, ipAddress, status, clientId } = req.body;
        const newInstance = await prisma.instance.create({
            data: {
                name,
                ipAddress,
                status, // PROVISIONING, RUNNING, etc.
                clientId // Optional mapping
            }
        });
        res.status(201).json(newInstance);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const assignInstance = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { clientId, assignedTo } = req.body; // assignedTo is optional DevOps user ID

        const updatedInstance = await prisma.instance.update({
            where: { id },
            data: {
                clientId,
                assignedTo
            }
        });
        res.json(updatedInstance);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updateInstanceStatus = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const updatedInstance = await prisma.instance.update({
            where: { id },
            data: { status }
        });
        res.json(updatedInstance);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};

export const updateInstance = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { name, ipAddress, status, clientId } = req.body;

        const updatedInstance = await prisma.instance.update({
            where: { id },
            data: {
                name,
                ipAddress,
                status,
                clientId
            }
        });
        res.json(updatedInstance);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
};
