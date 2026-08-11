import { Router } from 'express';
import { login, quickLogin, getMe } from '../controllers/authController';
import { getDashboardSummary } from '../controllers/dashboardController';
import { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer } from '../controllers/customerController';
import { getCylinders, getCylinderBySerialOrQr, createCylinder, updateCylinder, deleteCylinder } from '../controllers/cylinderController';
import { getPriceLists, createOrUpdatePriceList } from '../controllers/priceListController';
import { getRentals, getRentalById, createRental, cancelRental } from '../controllers/rentalController';
import { processReturn } from '../controllers/returnController';
import { getRefillHistory, createRefill } from '../controllers/refillController';
import { getDeliveries, assignCourier, updateDeliveryStatus } from '../controllers/deliveryController';
import { getPayments, createPayment } from '../controllers/paymentController';
import { getRentalReport, getRefillReport, getStockReport, getFinancialReport } from '../controllers/reportController';
import { getBranches, createBranch, deleteBranch } from '../controllers/branchController';

import { getUsers, createUser, getRoles } from '../controllers/userController';
import { getSettings, updateSettings } from '../controllers/settingsController';
import { getCylinderSales, createCylinderSale, getCylinderPurchases, createCylinderPurchase } from '../controllers/salesController';
import { authenticateToken, requireRoles } from '../middleware/authMiddleware';


const router = Router();

// Public / Auth Routes
router.post('/auth/login', login);
router.post('/auth/quick-login', quickLogin);
router.get('/auth/me', authenticateToken, getMe);

// Dashboard
router.get('/dashboard/summary', authenticateToken, getDashboardSummary);

// Master Data: Customers
router.get('/customers', authenticateToken, getCustomers);
router.get('/customers/:id', authenticateToken, getCustomerById);
router.post('/customers', authenticateToken, createCustomer);
router.put('/customers/:id', authenticateToken, updateCustomer);
router.delete('/customers/:id', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), deleteCustomer);

// Master Data: Cylinders
router.get('/cylinders', authenticateToken, getCylinders);
router.get('/cylinders/lookup/:identifier', authenticateToken, getCylinderBySerialOrQr);
router.post('/cylinders', authenticateToken, createCylinder);
router.put('/cylinders/:id', authenticateToken, updateCylinder);
router.delete('/cylinders/:id', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), deleteCylinder);

import { getAccessories, createAccessory, updateAccessory, deleteAccessory } from '../controllers/accessoryController';

// Master Data: Price Lists
router.get('/price-lists', authenticateToken, getPriceLists);
router.post('/price-lists', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), createOrUpdatePriceList);

// Master Data: Accessories & Companion Equipment
router.get('/accessories', authenticateToken, getAccessories);
router.post('/accessories', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), createAccessory);
router.put('/accessories/:id', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), updateAccessory);
router.delete('/accessories/:id', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), deleteAccessory);


// Transactions: Rentals (Sewa)
router.get('/rentals', authenticateToken, getRentals);
router.get('/rentals/:id', authenticateToken, getRentalById);
router.post('/rentals', authenticateToken, createRental);
router.post('/rentals/:id/cancel', authenticateToken, cancelRental);

// Transactions: Returns (Pengembalian)
router.post('/returns', authenticateToken, processReturn);

// Transactions: Refills (Isi Ulang)

router.get('/refills', authenticateToken, getRefillHistory);
router.post('/refills', authenticateToken, createRefill);

// Transactions: Sales (Penjualan Tabung Beli Putus)
router.get('/sales', authenticateToken, getCylinderSales);
router.post('/sales', authenticateToken, createCylinderSale);

// Transactions: Purchases (Pengadaan Tabung Baru dari Supplier)
router.get('/purchases', authenticateToken, getCylinderPurchases);
router.post('/purchases', authenticateToken, createCylinderPurchase);


// Deliveries (Antar Jemput)
router.get('/deliveries', authenticateToken, getDeliveries);
router.put('/deliveries/:id/assign', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER', 'ADMIN']), assignCourier);
router.put('/deliveries/:id/status', authenticateToken, updateDeliveryStatus);

// Payments (Pembayaran)
router.get('/payments', authenticateToken, getPayments);
router.post('/payments', authenticateToken, createPayment);

// Reports (Laporan)
router.get('/reports/rentals', authenticateToken, getRentalReport);
router.get('/reports/refills', authenticateToken, getRefillReport);
router.get('/reports/stock', authenticateToken, getStockReport);
router.get('/reports/financial', authenticateToken, getFinancialReport);

// Admin & Branch Management
router.get('/branches', authenticateToken, getBranches);
router.post('/branches', authenticateToken, requireRoles(['SUPER_ADMIN']), createBranch);
router.delete('/branches/:id', authenticateToken, requireRoles(['SUPER_ADMIN']), deleteBranch);

router.get('/users', authenticateToken, getUsers);
router.post('/users', authenticateToken, requireRoles(['SUPER_ADMIN']), createUser);
router.get('/roles', authenticateToken, getRoles);

// Settings
router.get('/settings', authenticateToken, getSettings);
router.put('/settings', authenticateToken, requireRoles(['SUPER_ADMIN', 'OWNER']), updateSettings);

export default router;
