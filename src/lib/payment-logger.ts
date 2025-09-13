import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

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

export interface PaymentData {
  payments: PaymentRecord[];
  metadata: {
    version: string;
    createdAt: string;
    lastUpdated: string;
    totalPayments: number;
    totalAmount: number;
  };
}

export class PaymentLogger {
  private dataPath: string;

  constructor() {
    this.dataPath = path.join(process.cwd(), 'data', 'payments.json');
  }

  /**
   * Generate a unique payment ID
   */
  private generatePaymentId(): string {
    return `PAY-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  /**
   * Generate a unique order ID
   */
  private generateOrderId(): string {
    return `ORD-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  /**
   * Read payment data from file
   */
  private async readPaymentData(): Promise<PaymentData> {
    try {
      const data = await fs.readFile(this.dataPath, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      // If file doesn't exist or is corrupted, return empty structure
      return {
        payments: [],
        metadata: {
          version: '1.0.0',
          createdAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
          totalPayments: 0,
          totalAmount: 0,
        },
      };
    }
  }

  /**
   * Write payment data to file
   */
  private async writePaymentData(data: PaymentData): Promise<void> {
    // Ensure directory exists
    const dir = path.dirname(this.dataPath);
    await fs.mkdir(dir, { recursive: true });
    
    // Update metadata
    data.metadata.lastUpdated = new Date().toISOString();
    data.metadata.totalPayments = data.payments.length;
    data.metadata.totalAmount = data.payments.reduce((sum, payment) => {
      return payment.status === 'success' ? sum + payment.amount : sum;
    }, 0);

    await fs.writeFile(this.dataPath, JSON.stringify(data, null, 2));
  }

  /**
   * Create a new payment record
   */
  async createPayment(paymentData: Partial<PaymentRecord>): Promise<PaymentRecord> {
    const data = await this.readPaymentData();
    
    const payment: PaymentRecord = {
      id: paymentData.id || this.generatePaymentId(),
      orderId: paymentData.orderId || this.generateOrderId(),
      amount: paymentData.amount || 0,
      currency: paymentData.currency || 'TRY',
      status: paymentData.status || 'pending',
      paymentMethod: paymentData.paymentMethod || 'card',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...paymentData,
    };

    data.payments.push(payment);
    await this.writePaymentData(data);

    return payment;
  }

  /**
   * Update payment status
   */
  async updatePaymentStatus(
    paymentId: string,
    status: PaymentRecord['status'],
    gatewayResponse?: any
  ): Promise<PaymentRecord | null> {
    const data = await this.readPaymentData();
    const paymentIndex = data.payments.findIndex(p => p.id === paymentId);

    if (paymentIndex === -1) {
      return null;
    }

    const payment = data.payments[paymentIndex];
    if (!payment) {
      return null;
    }
    
    payment.status = status;
    payment.updatedAt = new Date().toISOString();
    
    if (gatewayResponse) {
      payment.paymentGatewayResponse = gatewayResponse;
    }

    if (status === 'success') {
      payment.successAt = new Date().toISOString();
    } else if (status === 'failed') {
      payment.failAt = new Date().toISOString();
    }

    data.payments[paymentIndex] = payment;
    await this.writePaymentData(data);

    return payment;
  }

  /**
   * Get payment by ID
   */
  async getPayment(paymentId: string): Promise<PaymentRecord | null> {
    const data = await this.readPaymentData();
    return data.payments.find(p => p.id === paymentId) || null;
  }

  /**
   * Get payment by order ID
   */
  async getPaymentByOrderId(orderId: string): Promise<PaymentRecord | null> {
    const data = await this.readPaymentData();
    return data.payments.find(p => p.orderId === orderId) || null;
  }

  /**
   * Get all payments with pagination and filters
   */
  async getPayments(options: {
    page?: number;
    limit?: number;
    status?: PaymentRecord['status'];
    paymentMethod?: PaymentRecord['paymentMethod'];
    startDate?: string;
    endDate?: string;
  } = {}): Promise<{
    payments: PaymentRecord[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }> {
    const data = await this.readPaymentData();
    let filteredPayments = [...data.payments];

    // Apply filters
    if (options.status) {
      filteredPayments = filteredPayments.filter(p => p.status === options.status);
    }

    if (options.paymentMethod) {
      filteredPayments = filteredPayments.filter(p => p.paymentMethod === options.paymentMethod);
    }

    if (options.startDate) {
      filteredPayments = filteredPayments.filter(p => p.createdAt >= options.startDate!);
    }

    if (options.endDate) {
      filteredPayments = filteredPayments.filter(p => p.createdAt <= options.endDate!);
    }

    // Sort by creation date (newest first)
    filteredPayments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply pagination
    const page = options.page || 1;
    const limit = options.limit || 20;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedPayments = filteredPayments.slice(startIndex, endIndex);

    return {
      payments: paginatedPayments,
      pagination: {
        page,
        limit,
        total: filteredPayments.length,
        totalPages: Math.ceil(filteredPayments.length / limit),
      },
    };
  }

  /**
   * Get payment statistics
   */
  async getPaymentStats(): Promise<{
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
  }> {
    const data = await this.readPaymentData();
    const payments = data.payments;

    const stats = {
      totalPayments: payments.length,
      totalAmount: 0,
      successfulPayments: 0,
      failedPayments: 0,
      pendingPayments: 0,
      cancelledPayments: 0,
      averageAmount: 0,
      successRate: 0,
      paymentsByMethod: {} as Record<string, number>,
      paymentsByStatus: {} as Record<string, number>,
      recentPayments: [] as PaymentRecord[],
    };

    // Calculate statistics
    payments.forEach(payment => {
      // Amount calculations
      if (payment.status === 'success') {
        stats.totalAmount += payment.amount;
        stats.successfulPayments++;
      }

      // Status counts
      stats.paymentsByStatus[payment.status] = (stats.paymentsByStatus[payment.status] || 0) + 1;

      // Method counts
      stats.paymentsByMethod[payment.paymentMethod] = (stats.paymentsByMethod[payment.paymentMethod] || 0) + 1;

      // Individual status counts
      switch (payment.status) {
        case 'success':
          stats.successfulPayments++;
          break;
        case 'failed':
          stats.failedPayments++;
          break;
        case 'pending':
          stats.pendingPayments++;
          break;
        case 'cancelled':
          stats.cancelledPayments++;
          break;
      }
    });

    // Calculate derived statistics
    stats.averageAmount = stats.successfulPayments > 0 ? stats.totalAmount / stats.successfulPayments : 0;
    stats.successRate = stats.totalPayments > 0 ? (stats.successfulPayments / stats.totalPayments) * 100 : 0;

    // Get recent payments (last 10)
    stats.recentPayments = payments
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    return stats;
  }

  /**
   * Delete payment (for cleanup purposes)
   */
  async deletePayment(paymentId: string): Promise<boolean> {
    const data = await this.readPaymentData();
    const initialLength = data.payments.length;
    
    data.payments = data.payments.filter(p => p.id !== paymentId);
    
    if (data.payments.length < initialLength) {
      await this.writePaymentData(data);
      return true;
    }
    
    return false;
  }

  /**
   * Clear all payments (for testing purposes)
   */
  async clearAllPayments(): Promise<void> {
    const data = await this.readPaymentData();
    data.payments = [];
    await this.writePaymentData(data);
  }

  /**
   * Log payment event for analytics and monitoring
   */
  logPaymentEvent(event: 'success' | 'failed' | 'pending', payment: PaymentRecord): void {
    const logEntry = {
      timestamp: new Date().toISOString(),
      event,
      paymentId: payment.id,
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      customerInfo: payment.customerInfo,
      metadata: payment.metadata,
    };

    // Log to console for development/debugging
    console.log(`📊 Payment Event: ${event.toUpperCase()}`, {
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      customer: payment.customerInfo?.name || payment.customerInfo?.email || 'Anonymous',
    });

    // TODO: Send to external analytics service (Google Analytics, Mixpanel, etc.)
    // await sendToAnalytics(logEntry);

    // TODO: Send to monitoring service (Sentry, DataDog, etc.)
    // await sendToMonitoring(logEntry);
  }
}

// Export singleton instance
export const paymentLogger = new PaymentLogger();
