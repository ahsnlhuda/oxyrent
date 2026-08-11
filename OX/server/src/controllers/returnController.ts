import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const processReturn = async (req: AuthRequest, res: Response) => {
  try {
    const {
      rentalId,
      returnItems, // Array of { cylinderId, conditionOnReturn, statusAfterReturn }
      lateFeePerDay = 30000,
      damageFee = 0,
      notes,
    } = req.body;

    if (!rentalId || !returnItems || !Array.isArray(returnItems)) {
      return res.status(400).json({ error: 'Rental ID dan rincian tabung yang dikembalikan harus diisi.' });
    }

    const rental = await prisma.rental.findUnique({
      where: { id: rentalId },
      include: {
        rentalItems: true,
        customer: true,
      },
    });

    if (!rental) return res.status(404).json({ error: 'Data transaksi sewa tidak ditemukan.' });
    if (rental.status === 'RETURNED') {
      return res.status(400).json({ error: 'Tabung untuk transaksi ini sudah dikembalikan sebelumnya.' });
    }

    const returnDate = new Date();
    const dueDate = new Date(rental.dueDate);

    // Calculate late days
    let lateDays = 0;
    if (returnDate > dueDate) {
      const diffTime = Math.abs(returnDate.getTime() - dueDate.getTime());
      lateDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const calculatedLateFee = lateDays * parseFloat(lateFeePerDay || 30000);
    const numericDamageFee = parseFloat(damageFee || 0);

    // Deposit refund calculation
    const initialDeposit = rental.depositAmount;
    const deductions = calculatedLateFee + numericDamageFee;
    const depositRefund = Math.max(0, initialDeposit - deductions);
    const finalTotal = deductions > initialDeposit ? deductions - initialDeposit : 0;

    const returnTx = await prisma.$transaction(async (tx) => {
      // 1. Create ReturnTransaction record
      const newReturnTx = await tx.returnTransaction.create({
        data: {
          rentalId,
          userId: req.user?.userId!,
          returnDate,
          lateDays,
          lateFee: calculatedLateFee,
          damageFee: numericDamageFee,
          depositRefund,
          finalTotal,
          notes: notes || null,
          returnItems: {
            create: returnItems.map((item: any) => ({
              cylinderId: item.cylinderId,
              conditionOnReturn: item.conditionOnReturn || 'Bagus',
              statusAfterReturn: item.statusAfterReturn || 'EMPTY',
            })),
          },
        },
      });

      // 2. Update Rental status to RETURNED
      await tx.rental.update({
        where: { id: rentalId },
        data: { status: 'RETURNED' },
      });

      // 3. Update Cylinder statuses to EMPTY or SERVICE
      for (const item of returnItems) {
        const nextStatus = item.statusAfterReturn || (item.conditionOnReturn === 'Rusak' ? 'SERVICE' : 'EMPTY');
        await tx.cylinder.update({
          where: { id: item.cylinderId },
          data: {
            status: nextStatus,
            condition: item.conditionOnReturn || 'Bagus',
            serviceDate: nextStatus === 'SERVICE' ? new Date() : undefined,
          },
        });
      }

      // 4. Create Payment entry if refund or penalty settled
      if (depositRefund > 0 || finalTotal > 0) {
        await tx.payment.create({
          data: {
            branchId: rental.branchId,
            returnTransactionId: newReturnTx.id,
            paymentDate: returnDate,
            method: 'CASH',
            amount: depositRefund > 0 ? -depositRefund : finalTotal,
            referenceNumber: `RT-REF-${rental.invoiceNumber}`,
            notes: depositRefund > 0 ? 'Pengembalian Deposit Pelanggan' : 'Pembayaran denda keterlambatan/kerusakan',
          },
        });
      }

      return newReturnTx;
    });

    return res.json({
      message: 'Pengembalian tabung berhasil diproses.',
      returnTransaction: returnTx,
      lateDays,
      lateFee: calculatedLateFee,
      depositRefund,
    });
  } catch (error: any) {
    console.error('Process Return Error:', error);
    return res.status(500).json({ error: 'Gagal memproses pengembalian tabung.' });
  }
};
