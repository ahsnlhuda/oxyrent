import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';


export const getDashboardSummary = async (req: AuthRequest, res: Response) => {
  try {
    const branchId = req.query.branchId as string || req.user?.branchId;
    const branchFilter = branchId ? { branchId } : {};

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endToday = new Date();
    endToday.setHours(23, 59, 59, 999);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // 1. Stock Statistics
    const availableCylinders = await prisma.cylinder.count({
      where: { ...branchFilter, status: 'FULL' },
    });

    const rentedCylinders = await prisma.cylinder.count({
      where: { ...branchFilter, status: 'RENTED' },
    });

    const totalCylinders = await prisma.cylinder.count({
      where: branchFilter,
    });

    const emptyCylinders = await prisma.cylinder.count({
      where: { ...branchFilter, status: 'EMPTY' },
    });

    const serviceCylinders = await prisma.cylinder.count({
      where: { ...branchFilter, status: 'SERVICE' },
    });

    // 2. Rentals Due & Overdue
    const dueTodayCount = await prisma.rental.count({
      where: {
        ...branchFilter,
        status: { in: ['ACTIVE', 'OVERDUE'] },
        dueDate: { gte: today, lte: endToday },
      },
    });

    const overdueCount = await prisma.rental.count({
      where: {
        ...branchFilter,
        status: { in: ['ACTIVE', 'OVERDUE'] },
        dueDate: { lt: today },
      },
    });

    // 3. Refills Today
    const refillsTodayCount = await prisma.refillTransaction.count({
      where: {
        ...branchFilter,
        refillDate: { gte: today, lte: endToday },
      },
    });

    // 4. Financial Revenues
    const paymentsToday = await prisma.payment.aggregate({
      where: {
        ...branchFilter,
        paymentDate: { gte: today, lte: endToday },
      },
      _sum: { amount: true },
    });

    const paymentsMonth = await prisma.payment.aggregate({
      where: {
        ...branchFilter,
        paymentDate: { gte: firstDayOfMonth },
      },
      _sum: { amount: true },
    });

    const revenueToday = paymentsToday._sum.amount || 0;
    const revenueMonth = paymentsMonth._sum.amount || 0;

    // 5. Utilization Rate
    const utilizationRate = totalCylinders > 0 ? Math.round((rentedCylinders / totalCylinders) * 100) : 0;

    // 6. 30-Day Revenue Chart
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const paymentsLast30Days = await prisma.payment.findMany({
      where: {
        ...branchFilter,
        paymentDate: { gte: thirtyDaysAgo },
      },
      select: {
        paymentDate: true,
        amount: true,
      },
    });

    // Group 30 days revenue by date string
    const revenueMap: { [dateStr: string]: number } = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      revenueMap[key] = 0;
    }

    paymentsLast30Days.forEach((p) => {
      const dateKey = p.paymentDate.toISOString().split('T')[0];
      if (revenueMap[dateKey] !== undefined) {
        revenueMap[dateKey] += p.amount;
      }
    });

    const revenueChartData = Object.keys(revenueMap).map((date) => ({
      date: date.substring(5), // MM-DD
      fullDate: date,
      revenue: revenueMap[date],
    }));

    // 7. Refills per day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const refillsLast7Days = await prisma.refillTransaction.findMany({
      where: {
        ...branchFilter,
        refillDate: { gte: sevenDaysAgo },
      },
      select: { refillDate: true },
    });

    const refillMap: { [dateStr: string]: number } = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      refillMap[key] = 0;
    }

    refillsLast7Days.forEach((r) => {
      const dateKey = r.refillDate.toISOString().split('T')[0];
      if (refillMap[dateKey] !== undefined) {
        refillMap[dateKey] += 1;
      }
    });

    const refillChartData = Object.keys(refillMap).map((date) => ({
      date: date.substring(5),
      fullDate: date,
      count: refillMap[date],
    }));

    // 8. Hydrotest Reminders (within 30 days)
    const thirtyDaysFuture = new Date();
    thirtyDaysFuture.setDate(thirtyDaysFuture.getDate() + 30);

    const hydrotestWarnings = await prisma.cylinder.findMany({
      where: {
        ...branchFilter,
        hydrotestDate: { lte: thirtyDaysFuture },
      },
      select: {
        id: true,
        serialNumber: true,
        size: true,
        type: true,
        hydrotestDate: true,
        status: true,
      },
      take: 5,
    });

    // 9. Overdue Rentals Table
    const overdueRentals = await prisma.rental.findMany({
      where: {
        ...branchFilter,
        status: { in: ['ACTIVE', 'OVERDUE'] },
        dueDate: { lt: today },
      },
      include: {
        customer: true,
        rentalItems: { include: { cylinder: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 5,
    });

    return res.json({
      summary: {
        availableCylinders,
        rentedCylinders,
        emptyCylinders,
        serviceCylinders,
        totalCylinders,
        dueTodayCount,
        overdueCount,
        refillsTodayCount,
        revenueToday,
        revenueMonth,
        utilizationRate,
      },
      charts: {
        revenueChart: revenueChartData,
        refillChart: refillChartData,
      },
      alerts: {
        hydrotestWarnings,
        overdueRentals,
      },
    });
  } catch (error: any) {
    console.error('Dashboard Error:', error);
    return res.status(500).json({ error: 'Gagal memuat data dashboard.' });
  }
};
