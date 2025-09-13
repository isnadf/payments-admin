import crypto from 'crypto';
import type { PaymentRecord } from './payment-logger';

export interface WebhookPayload {
  event: 'payment.success' | 'payment.failed' | 'payment.pending';
  payment: PaymentRecord;
  timestamp: string;
  signature?: string;
}

export interface WebhookConfig {
  url: string;
  secret?: string;
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export class WebhookService {
  private config: WebhookConfig;

  constructor(config: WebhookConfig) {
    this.config = {
      timeout: 10000, // 10 seconds
      retries: 3,
      retryDelay: 1000, // 1 second
      ...config,
    };
  }

  /**
   * Generate webhook signature for security
   */
  private generateSignature(payload: string, secret: string): string {
    return `sha256=${crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')}`;
  }

  /**
   * Sleep function for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Send webhook with retry mechanism
   */
  async sendWebhook(
    event: WebhookPayload['event'],
    payment: PaymentRecord,
    attempt: number = 1
  ): Promise<{ success: boolean; error?: string; attempt: number }> {
    const payload: WebhookPayload = {
      event,
      payment,
      timestamp: new Date().toISOString(),
    };

    const payloadString = JSON.stringify(payload);

    // Add signature if secret is configured
    if (this.config.secret) {
      payload.signature = this.generateSignature(payloadString, this.config.secret);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'PaymentWebhook/1.0',
    };

    if (this.config.secret) {
      headers['X-Webhook-Signature'] = payload.signature!;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(this.config.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const responseData = await response.json();
      
      console.log(`Webhook sent successfully for payment ${payment.id} (attempt ${attempt})`);
      
      return {
        success: true,
        attempt,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      console.error(`Webhook failed for payment ${payment.id} (attempt ${attempt}):`, errorMessage);

      // Retry logic
      if (attempt < this.config.retries!) {
        const delay = this.config.retryDelay! * Math.pow(2, attempt - 1); // Exponential backoff
        console.log(`Retrying webhook in ${delay}ms...`);
        
        await this.sleep(delay);
        return this.sendWebhook(event, payment, attempt + 1);
      }

      return {
        success: false,
        error: errorMessage,
        attempt,
      };
    }
  }

  /**
   * Send payment success webhook
   */
  async sendPaymentSuccess(payment: PaymentRecord): Promise<{ success: boolean; error?: string; attempt: number }> {
    return this.sendWebhook('payment.success', payment);
  }

  /**
   * Send payment failure webhook
   */
  async sendPaymentFailed(payment: PaymentRecord): Promise<{ success: boolean; error?: string; attempt: number }> {
    return this.sendWebhook('payment.failed', payment);
  }

  /**
   * Send payment pending webhook
   */
  async sendPaymentPending(payment: PaymentRecord): Promise<{ success: boolean; error?: string; attempt: number }> {
    return this.sendWebhook('payment.pending', payment);
  }

  /**
   * Test webhook connectivity
   */
  async testWebhook(): Promise<{ success: boolean; error?: string; responseTime?: number }> {
    const testPayment: PaymentRecord = {
      id: 'TEST-PAYMENT',
      orderId: 'TEST-ORDER',
      amount: 0,
      currency: 'TRY',
      status: 'pending',
      paymentMethod: 'card',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      customerInfo: {
        email: 'test@example.com',
        name: 'Test User',
      },
      metadata: {
        ip: '127.0.0.1',
        userAgent: 'Test Agent',
      },
    };

    const startTime = Date.now();
    const result = await this.sendPaymentPending(testPayment);
    const responseTime = Date.now() - startTime;

    return {
      success: result.success,
      error: result.error,
      responseTime,
    };
  }

  /**
   * Verify webhook signature
   */
  verifySignature(payload: string, signature: string, secret: string): boolean {
    if (!signature.startsWith('sha256=')) {
      return false;
    }

    const expectedSignature = this.generateSignature(payload, secret);
    return signature === expectedSignature;
  }
}

// Export singleton instance (will be configured with environment variables)
export const webhookService = new WebhookService({
  url: process.env.ADMIN_DASHBOARD_WEBHOOK_URL || '',
  secret: process.env.WEBHOOK_SECRET,
  timeout: parseInt(process.env.WEBHOOK_TIMEOUT || '10000'),
  retries: parseInt(process.env.WEBHOOK_RETRIES || '3'),
  retryDelay: parseInt(process.env.WEBHOOK_RETRY_DELAY || '1000'),
});
