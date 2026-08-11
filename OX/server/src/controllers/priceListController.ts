import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getPriceLists = async (req: AuthRequest, res: Response) => {
  try {
    const { branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const priceLists = await prisma.priceList.findMany({
      where: targetBranch ? { branchId: targetBranch } : {},
      include: { branch: { select: { name: true } } },
      orderBy: { cylinderSize: 'asc' },
    });

    return res.json(priceLists);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil daftar harga.' });
  }
};

export const createOrUpdatePriceList = async (req: AuthRequest, res: Response) => {
  try {
    const { cylinderSize, rentalDaily, rentalWeekly, rentalMonthly, refillPrice, depositAmount, deliveryFee, pickupFee, branchId } = req.body;

    const targetBranch = branchId || req.user?.branchId;

    const existing = await prisma.priceList.findFirst({
      where: {
        branchId: targetBranch,
        cylinderSize,
      },
    });

    let priceList;
    if (existing) {
      priceList = await prisma.priceList.update({
        where: { id: existing.id },
        data: {
          rentalDaily: parseFloat(rentalDaily),
          rentalWeekly: parseFloat(rentalWeekly),
          rentalMonthly: parseFloat(rentalMonthly),
          refillPrice: parseFloat(refillPrice),
          depositAmount: parseFloat(depositAmount),
          deliveryFee: parseFloat(deliveryFee || 0),
          pickupFee: parseFloat(pickupFee || 0),
        },
      });
    } else {
      priceList = await prisma.priceList.create({
        data: {
          branchId: targetBranch!,
          cylinderSize,
          rentalDaily: parseFloat(rentalDaily),
          rentalWeekly: parseFloat(rentalWeekly),
          rentalMonthly: parseFloat(rentalMonthly),
          refillPrice: parseFloat(refillPrice),
          depositAmount: parseFloat(depositAmount),
          deliveryFee: parseFloat(deliveryFee || 0),
          pickupFee: parseFloat(pickupFee || 0),
        },
      });
    }

    return res.json({ message: 'Daftar harga berhasil disimpan.', priceList });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menyimpan harga.' });
  }
};
