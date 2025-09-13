import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { env } from '~/env';
import { paymentLogger } from '~/lib/payment-logger';
import { 
  validateWebhookPayload, 
  sanitizeInput, 
  getClientIP, 
  logSecurityEvent,
  SECURITY_HEADERS 
} from '~/lib/security';

// Payment interface matching the Palestinian Fund system
interface PaymentRecord {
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

interface WebhookPayload {
  event: 'payment.success' | 'payment.failed' | 'payment.pending';
  payment: PaymentRecord;
  timestamp: string;
  signature?: string;
}

export async function POST(request: NextRequest) {
  const clientIP = getClientIP(request);
  
  try {
    // Parse and sanitize the payload
    const rawPayload = await request.json();
    const payload: WebhookPayload = sanitizeInput(rawPayload);
    
    console.log('🔔 Received payment webhook:', payload.event, 'for payment', payload.payment.id, 'from IP:', clientIP);
    
    // Validate webhook payload structure
    if (!validateWebhookPayload(payload)) {
      logSecurityEvent('invalid_webhook_payload', { 
        payload: rawPayload, 
        clientIP 
      }, request);
      return NextResponse.json(
        { error: 'Invalid webhook payload' }, 
        { status: 400, headers: SECURITY_HEADERS }
      );
    }
    
    // Verify webhook signature for security
    const signature = request.headers.get('X-Webhook-Signature');
    const secret = env.WEBHOOK_SECRET;
    
    if (secret && signature) {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex');
      
      if (signature !== `sha256=${expectedSignature}`) {
        logSecurityEvent('invalid_webhook_signature', { 
          clientIP,
          orderId: payload.payment.orderId 
        }, request);
        console.error('❌ Invalid webhook signature from IP:', clientIP);
        return NextResponse.json(
          { error: 'Invalid signature' }, 
          { status: 401, headers: SECURITY_HEADERS }
        );
      }
    } else if (env.NODE_ENV === 'production') {
      // In production, signature verification is mandatory
      logSecurityEvent('missing_webhook_signature', { 
        clientIP,
        orderId: payload.payment.orderId 
      }, request);
      return NextResponse.json(
        { error: 'Webhook signature required' }, 
        { status: 401, headers: SECURITY_HEADERS }
      );
    }
    
    // Process the webhook payload
    const { event, payment, timestamp } = payload;
    
    // Store the payment in our admin dashboard database
    try {
      if (event === 'payment.success' || event === 'payment.failed' || event === 'payment.pending') {
        // Check if payment already exists
        let existingPayment = await paymentLogger.getPaymentByOrderId(payment.orderId);
        
        if (!existingPayment) {
          // Create new payment record
          await paymentLogger.createPayment({
            id: payment.id,
            orderId: payment.orderId,
            amount: payment.amount,
            currency: payment.currency,
            status: payment.status,
            paymentMethod: payment.paymentMethod,
            customerInfo: payment.customerInfo,
            metadata: payment.metadata,
            paymentGatewayResponse: payment.paymentGatewayResponse,
            createdAt: payment.createdAt,
            updatedAt: payment.updatedAt,
            successAt: payment.successAt,
            failAt: payment.failAt,
          });
        } else {
          // Update existing payment
          await paymentLogger.updatePaymentStatus(
            existingPayment.id,
            payment.status,
            payment.paymentGatewayResponse
          );
        }
        
        // Handle different payment events
        switch (event) {
          case 'payment.success':
            await handleSuccessfulPayment(payment);
            break;
            
          case 'payment.failed':
            await handleFailedPayment(payment);
            break;
            
          case 'payment.pending':
            await handlePendingPayment(payment);
            break;
            
          default:
            console.log('❓ Unknown payment event:', event);
        }
        
        console.log(`✅ Payment ${payment.orderId} ${event} processed successfully`);
      }
    } catch (dbError) {
      console.error('❌ Error processing payment in database:', dbError);
      // Don't fail the webhook if database update fails
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `Payment ${event} processed successfully` 
    }, { 
      status: 200, 
      headers: SECURITY_HEADERS 
    });
    
  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    logSecurityEvent('webhook_processing_error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      clientIP 
    }, request);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}

// Handle successful payments
async function handleSuccessfulPayment(payment: PaymentRecord) {
  console.log('✅ Payment successful:', {
    orderId: payment.orderId,
    amount: payment.amount,
    currency: payment.currency,
    customerInfo: payment.customerInfo
  });
  
  // Log successful payment for analytics
  paymentLogger.logPaymentEvent('success', payment);
  
  // TODO: Send success notification (email, SMS, etc.)
  // await sendSuccessNotification(payment);
  
  // TODO: Update external analytics (Google Analytics, Mixpanel, etc.)
  // await updatePaymentMetrics(payment);
}

// Handle failed payments
async function handleFailedPayment(payment: PaymentRecord) {
  console.log('❌ Payment failed:', {
    orderId: payment.orderId,
    amount: payment.amount,
    reason: payment.paymentGatewayResponse?.responseMessage
  });
  
  // Log failed payment for analytics
  paymentLogger.logPaymentEvent('failed', payment);
  
  // TODO: Send failure notification (email, SMS, etc.)
  // await sendFailureNotification(payment);
}

// Handle pending payments
async function handlePendingPayment(payment: PaymentRecord) {
  console.log('⏳ Payment pending:', {
    orderId: payment.orderId,
    amount: payment.amount
  });
  
  // Log pending payment for analytics
  paymentLogger.logPaymentEvent('pending', payment);
}

// Optional: Add GET method for webhook verification
export async function GET(request: NextRequest) {
  return NextResponse.json({
    message: 'Payment webhook endpoint is active',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: env.NODE_ENV
  }, { 
    status: 200, 
    headers: SECURITY_HEADERS 
  });
}
