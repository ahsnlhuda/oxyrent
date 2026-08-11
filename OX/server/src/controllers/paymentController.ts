import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getPayments = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, method, branchId } = req.query;
    const targetBranch = (branchId as string) || req.user?.branchId;

    const where: any = {};
    if (targetBranch) where.branchId = targetBranch;
    if (method) where.method = method as string;
    if (startDate && endDate) {
      where.paymentDate = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    const payments = await prisma.payment.findMany({
      where,
      include: {
        rental: { include: { customer: true } },
        refillTransaction: { include: { cylinder: true } },
        returnTransaction: true,
      },
      orderBy: { paymentDate: 'desc' },
    });

    return res.json(payments);
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mengambil riwayat pembayaran.' });
  }
};

export const createPayment = async (req: AuthRequest, res: Response) => {
  try {
    const { rentalId, amount, method = 'CASH', referenceNumber, notes } = req.body;

    if (!rentalId || !amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Rental ID dan Jumlah Pembayaran valid harus diisi.' });
    }

    const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
    if (!rental) return res.status(404).json({ error: 'Transaksi sewa tidak ditemukan.' });

    const numericAmount = parseFloat(amount);
    const newPaidAmount = rental.paidAmount + numericAmount;

    let paymentStatus = rental.paymentStatus;
    if (newPaidAmount >= rental.totalAmount) {
      paymentStatus = 'PAID';
    } else if (newPaidAmount > 0) {
      paymentStatus = 'PARTIAL';
    }

    const payment = await prisma.$transaction(async (tx) => {
      // 1. Create Payment record
      const newPay = await tx.payment.create({
        data: {
          branchId: rental.branchId,
          rentalId,
          paymentDate: new Date(),
          method,
          amount: numericAmount,
          referenceNumber: referenceNumber || `PY-${rental.invoiceNumber}`,
          notes: notes || 'Pembayaran cicilan / pelunasan sewa',
        },
      });

      // 2. Update Rental paid amount and status
      await tx.rental.update({
        where: { id: rentalId },
        data: {
          paidAmount: newPaidAmount,
          paymentStatus,
        },
      });

      return newPay;
    });

    return res.status(201).json({ message: 'Pembayaran berhasil dicatat.', payment });
  } catch (error: any) {
    return res.status(500).json({ error: 'Gagal mencatat pembayaran.' });
  }
};
