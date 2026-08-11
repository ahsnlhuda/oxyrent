import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getDeliveries = async (req: AuthRequest, res: Response) => {
  try {
    const { status, courierId, orderType } = req.query;

    const where: any = {};
    if (status) where.status = status as string;
    if (courierId) where.courierId = courierId as string;
    if (orderType) where.orderType = orderType as string;

    // If user is Courier role, restrict to assigned deliveries or unassigned pending
    if (req.user?.role === 'KURIR') {
      where.OR = [
        { courierId: req.user.userId },
        { courierId: null, status: 'PENDING' },
      ];
    }

    const deliveries = await prisma.deliveryOrder.findMany({
      where,
      include: {
        rental: {
          include: {
            customer: true,
            rentalItems: { include: { cylinder: true } },
          },
        },
        courier: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return res.json(deliveries);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil data pengiriman.' });
  }
};

export const assignCourier = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { courierId, scheduledAt } = req.body;

    const delivery = await prisma.deliveryOrder.update({
      where: { id },
      data: {
        courierId,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
        status: 'SCHEDULED',
      },
      include: { courier: { select: { name: true } } },
    });

    return res.json({ message: 'Kurir berhasil ditugaskan.', delivery });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menugaskan kurir.' });
  }
};

export const updateDeliveryStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, proofImage, signatureImage, notes } = req.body;

    const data: any = { status, notes };
    if (status === 'COMPLETED') {
      data.completedAt = new Date();
    }
    if (proofImage) data.proofImage = proofImage;
    if (signatureImage) data.signatureImage = signatureImage;

    const delivery = await prisma.deliveryOrder.update({
      where: { id },
      data,
    });

    return res.json({ message: `Status pengiriman diperbarui menjadi ${status}.`, delivery });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal memperbarui status pengiriman.' });
  }
};
