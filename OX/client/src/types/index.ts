export type RoleName = 'SUPER_ADMIN' | 'OWNER' | 'ADMIN' | 'KURIR';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: RoleName;
  roleDescription?: string;
  branchId: string;
  branchName: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  city: string;
  _count?: {
    users: number;
    customers: number;
    cylinders: number;
    rentals: number;
  };
}

export interface Customer {
  id: string;
  branchId: string;
  name: string;
  nik?: string;
  phone: string;
  address: string;
  district: string;
  city: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  rentals?: any[];
}

export type CylinderSize = '1m3' | '1.5m3' | '2m3' | '6m3';
export type CylinderType = 'medis' | 'industri';
export type CylinderStatus = 'FULL' | 'EMPTY' | 'RENTED' | 'SERVICE' | 'LOST';

export interface Cylinder {
  id: string;
  branchId: string;
  serialNumber: string;
  qrCode: string;
  size: CylinderSize;
  type: CylinderType;
  status: CylinderStatus;
  hydrotestDate?: string;
  serviceDate?: string;
  condition: string;
  purchaseDate?: string;
  purchasePrice?: number;
  notes?: string;
  branch?: { name: string };
  rentalItems?: any[];
  refillTransactions?: any[];
}

export interface PriceList {
  id: string;
  branchId: string;
  cylinderSize: CylinderSize;
  rentalDaily: number;
  rentalWeekly: number;
  rentalMonthly: number;
  refillPrice: number;
  depositAmount: number;
  deliveryFee: number;
  pickupFee: number;
}

export type RentalType = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type RentalStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export interface RentalItem {
  id: string;
  rentalId: string;
  cylinderId: string;
  rentalPrice: number;
  qty: number;
  cylinder: Cylinder;
}

export interface Rental {
  id: string;
  branchId: string;
  customerId: string;
  userId: string;
  invoiceNumber: string;
  startDate: string;
  dueDate: string;
  rentalType: RentalType;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  depositAmount: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  status: RentalStatus;
  notes?: string;
  createdAt: string;
  customer: Customer;
  user: { name: string };
  branch?: Branch;
  rentalItems: RentalItem[];
  payments?: Payment[];
  deliveryOrders?: DeliveryOrder[];
  returnTransaction?: ReturnTransaction;
}

export interface ReturnTransaction {
  id: string;
  rentalId: string;
  userId: string;
  returnDate: string;
  lateDays: number;
  lateFee: number;
  damageFee: number;
  depositRefund: number;
  finalTotal: number;
  notes?: string;
  returnItems: {
    id: string;
    cylinderId: string;
    conditionOnReturn: string;
    statusAfterReturn: CylinderStatus;
    cylinder: Cylinder;
  }[];
}

export interface RefillTransaction {
  id: string;
  branchId: string;
  cylinderId: string;
  customerId?: string;
  userId: string;
  refillDate: string;
  pressureBefore: number;
  pressureAfter: number;
  refillPrice: number;
  operatorName: string;
  notes?: string;
  cylinder: Cylinder;
  customer?: Customer;
  user?: { name: string };
  payments?: Payment[];
}

export type DeliveryStatus = 'PENDING' | 'SCHEDULED' | 'ON_THE_WAY' | 'COMPLETED' | 'CANCELLED';

export interface DeliveryOrder {
  id: string;
  rentalId: string;
  courierId?: string;
  orderType: 'DELIVERY' | 'PICKUP';
  address: string;
  latitude?: number;
  longitude?: number;
  scheduledAt: string;
  completedAt?: string;
  status: DeliveryStatus;
  proofImage?: string;
  signatureImage?: string;
  notes?: string;
  rental?: Rental;
  courier?: { id: string; name: string; phone: string };
}

export interface Payment {
  id: string;
  branchId: string;
  rentalId?: string;
  refillTransactionId?: string;
  returnTransactionId?: string;
  paymentDate: string;
  method: 'CASH' | 'BANK_TRANSFER' | 'QRIS' | 'TEMPO';
  amount: number;
  referenceNumber?: string;
  notes?: string;
  rental?: { invoiceNumber: string; customer: { name: string } };
}

export interface DashboardSummary {
  availableCylinders: number;
  rentedCylinders: number;
  emptyCylinders: number;
  serviceCylinders: number;
  totalCylinders: number;
  dueTodayCount: number;
  overdueCount: number;
  refillsTodayCount: number;
  revenueToday: number;
  revenueMonth: number;
  utilizationRate: number;
}
