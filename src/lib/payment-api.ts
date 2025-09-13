// Fetch payments with pagination and filters
export async function fetchPayments(options: {
  page?: number;
  limit?: number;
  status?: string;
  paymentMethod?: string;
  startDate?: string;
  endDate?: string;
}) {
  const params = new URLSearchParams();
  
  if (options.page) params.append('page', options.page.toString());
  if (options.limit) params.append('limit', options.limit.toString());
  if (options.status) params.append('status', options.status);
  if (options.paymentMethod) params.append('paymentMethod', options.paymentMethod);
  if (options.startDate) params.append('startDate', options.startDate);
  if (options.endDate) params.append('endDate', options.endDate);

  try {
    // Fetch from Palestinian Student Fund API (Port 3001)
    const palestinianFundUrl = process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL || 'http://localhost:3001';
    const response = await fetch(`${palestinianFundUrl}/api/admin/payments?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout for production
      signal: AbortSignal.timeout(10000), // 10 seconds timeout
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success) {
      return data.data;
    } else {
      throw new Error(data.error || 'Failed to fetch payments');
    }
  } catch (error) {
    console.error('Error fetching payments:', error);
    
    // Return user-friendly error message
    if (error instanceof Error) {
      if (error.name === 'TimeoutError') {
        throw new Error('Request timed out. Please try again.');
      }
      throw new Error(`Failed to fetch payments: ${error.message}`);
    }
    
    throw new Error('An unexpected error occurred while fetching payments');
  }
}

// Fetch payment statistics
export async function fetchPaymentStats() {
  try {
    // Fetch from Palestinian Student Fund API (Port 3001)
    const palestinianFundUrl = process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL || 'http://localhost:3001';
    const response = await fetch(`${palestinianFundUrl}/api/admin/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout for production
      signal: AbortSignal.timeout(10000), // 10 seconds timeout
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success) {
      return data.data;
    } else {
      throw new Error(data.error || 'Failed to fetch stats');
    }
  } catch (error) {
    console.error('Error fetching payment stats:', error);
    
    // Return user-friendly error message
    if (error instanceof Error) {
      if (error.name === 'TimeoutError') {
        throw new Error('Request timed out. Please try again.');
      }
      throw new Error(`Failed to fetch stats: ${error.message}`);
    }
    
    throw new Error('An unexpected error occurred while fetching stats');
  }
}

// Fetch specific payment
export async function fetchPayment(orderId: string) {
  if (!orderId || typeof orderId !== 'string') {
    throw new Error('Order ID is required and must be a string');
  }

  try {
    // Fetch from Palestinian Student Fund API (Port 3001)
    const palestinianFundUrl = process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL || 'http://localhost:3001';
    const response = await fetch(`${palestinianFundUrl}/api/admin/payments/${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout for production
      signal: AbortSignal.timeout(10000), // 10 seconds timeout
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Payment not found');
      }
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.success) {
      return data.data;
    } else {
      throw new Error(data.error || 'Payment not found');
    }
  } catch (error) {
    console.error('Error fetching payment:', error);
    
    // Return user-friendly error message
    if (error instanceof Error) {
      if (error.name === 'TimeoutError') {
        throw new Error('Request timed out. Please try again.');
      }
      throw new Error(`Failed to fetch payment: ${error.message}`);
    }
    
    throw new Error('An unexpected error occurred while fetching payment');
  }
}

// Export payment interface for type safety
export interface PaymentRecord {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'success' | 'failed' | 'cancelled';
  paymentMethod: 'card' | 'bank';
  createdAt: string;
  updatedAt: string;
  successAt?: string;
  failAt?: string;
  paymentGatewayResponse?: any;
  customerInfo?: {
    email?: string;
    phone?: string;
    name?: string;
  };
  metadata?: {
    ip?: string;
    userAgent?: string;
    referrer?: string;
  };
}

export interface PaymentStats {
  totalPayments: number;
  totalAmount: number;
  successfulPayments: number;
  failedPayments: number;
  pendingPayments: number;
  cancelledPayments: number;
  averageAmount: number;
  successRate: number;
  paymentsByMethod: Record<string, number>;
  paymentsByStatus: Record<string, number>;
  recentPayments: PaymentRecord[];
}
