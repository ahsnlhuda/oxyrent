import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getRentalReport = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, branchId, customerId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (customerId) where.customerId = customerId as string;
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string + 'T23:59:59'),
      };
    }

    const rentals = await prisma.rental.findMany({
      where,
      include: {
        customer: true,
        rentalItems: { include: { cylinder: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalVolume = rentals.length;
    const totalRevenue = rentals.reduce((acc, r) => acc + r.totalAmount, 0);

    return res.json({ rentals, summary: { totalVolume, totalRevenue } });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menyusun laporan sewa.' });
  }
};

export const getRefillReport = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, branchId, operatorName } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (operatorName) where.operatorName = { contains: operatorName as string };
    if (startDate && endDate) {
      where.refillDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string + 'T23:59:59'),
      };
    }

    const refills = await prisma.refillTransaction.findMany({
      where,
      include: {
        cylinder: true,
        customer: true,
        user: { select: { name: true } },
      },
      orderBy: { refillDate: 'desc' },
    });

    const totalVolume = refills.length;
    const totalRevenue = refills.reduce((acc, r) => acc + r.refillPrice, 0);

    return res.json({ refills, summary: { totalVolume, totalRevenue } });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menyusun laporan isi ulang.' });
  }
};

export const getStockReport = async (req: AuthRequest, res: Response) => {
  try {
    const { branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where = targetBranch ? { branchId: targetBranch } : {};

    const fullCount = await prisma.cylinder.count({ where: { ...where, status: 'FULL' } });
    const emptyCount = await prisma.cylinder.count({ where: { ...where, status: 'EMPTY' } });
    const rentedCount = await prisma.cylinder.count({ where: { ...where, status: 'RENTED' } });
    const serviceCount = await prisma.cylinder.count({ where: { ...where, status: 'SERVICE' } });
    const totalCount = await prisma.cylinder.count({ where });

    const cylindersBySize = await prisma.cylinder.groupBy({
      by: ['size', 'status'],
      where,
      _count: { _all: true },
    });

    return res.json({
      summary: { fullCount, emptyCount, rentedCount, serviceCount, totalCount },
      cylindersBySize,
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menyusun laporan stok.' });
  }
};

export const getFinancialReport = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (startDate && endDate) {
      where.paymentDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string + 'T23:59:59'),
      };
    }

    const payments = await prisma.payment.findMany({
      where,
      include: {
        rental: { select: { invoiceNumber: true, customer: { select: { name: true } } } },
      },
      orderBy: { paymentDate: 'desc' },
    });

    // Calculate totals
    const totalInflow = payments.filter((p) => p.amount > 0).reduce((acc, p) => acc + p.amount, 0);
    const totalOutflow = payments.filter((p) => p.amount < 0).reduce((acc, p) => acc + Math.abs(p.amount), 0);
    const netCashflow = totalInflow - totalOutflow;

    // Outstanding Piutang (Unpaid rentals)
    const unpaidRentals = await prisma.rental.findMany({
      where: {
        ...(targetBranch ? { branchId: targetBranch } : {}),
        paymentStatus: { in: ['UNPAID', 'PARTIAL'] },
      },
      include: { customer: true },
    });

    const totalPiutang = unpaidRentals.reduce((acc, r) => acc + (r.totalAmount - r.paidAmount), 0);

    return res.json({
      payments,
      summary: {
        totalInflow,
        totalOutflow,
        netCashflow,
        totalPiutang,
        unpaidCount: unpaidRentals.length,
      },
      unpaidRentals,
    });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal menyusun laporan keuangan.' });
  }
};
