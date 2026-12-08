export type PaymentMethod = "CASH" | "UPI" | "CARD";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface CategoryDTO {
  id: number;
  name: string;
  description: string;
  _count?: { products: number };
}

export interface ProductDTO {
  id: number;
  productCode: string;
  name: string;
  categoryId: number;
  category: CategoryDTO;
  description: string;
  purchasePrice: number;
  sellingPrice: number;
  availableQuantity: number;
  minimumStockLevel: number;
  dateAdded: string;
}

export interface CustomerDTO {
  id: number;
  customerCode: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  address: string;
  createdAt: string;
  orderCount?: number;
  totalSpent?: number;
}

export interface SaleItemDTO {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
  quantity: number;
  purchasePrice: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SaleDTO {
  id: number;
  invoiceNumber: string;
  customerId: number | null;
  customer?: CustomerDTO | null;
  customerName: string;
  saleDate: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  notes: string;
  items: SaleItemDTO[];
}

export interface StoreSettingsDTO {
  id: number;
  storeName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  defaultTaxRate: number;
  currencySymbol: string;
}

export interface AdminProfileDTO {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: string;
}

export interface DashboardResponse {
  totalProducts: number;
  totalStockQuantity: number;
  todaySalesCount: number;
  todayRevenue: number;
  totalRevenue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalCustomers: number;
  weeklyLabels: string[];
  weeklyRevenue: number[];
  monthlyLabels: string[];
  monthlyRevenue: number[];
  bestSellingProducts: {
    productCode: string;
    productName: string;
    quantitySold: number;
    revenue: number;
  }[];
  lowStockProducts: ProductDTO[];
  recentSales: SaleDTO[];
  settings: StoreSettingsDTO;
}

export interface AnalyticsResponse {
  startDate: string;
  endDate: string;
  dailyStats: { revenue: number; transactions: number };
  weeklyStats: { revenue: number; transactions: number };
  monthlyStats: { revenue: number; transactions: number };
  yearlyStats: { revenue: number; transactions: number };
  totalRevenue: number;
  totalTax: number;
  totalProfit: number;
  totalTransactions: number;
  totalItemsSold: number;
  averageOrderValue: number;
  trendLabels: string[];
  trendRevenue: number[];
  paymentLabels: string[];
  paymentValues: number[];
  paymentCounts: number[];
  categoryLabels: string[];
  categoryValues: number[];
  bestSellingProducts: {
    productCode: string;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
    profit: number;
  }[];
  productAnalysis: {
    productCode: string;
    productName: string;
    categoryName: string;
    quantitySold: number;
    revenue: number;
    profit: number;
  }[];
  settings: StoreSettingsDTO;
}
