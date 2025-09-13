import { NextRequest } from 'next/server';
import crypto from 'crypto';

/**
 * Security utilities for production deployment
 */

/**
 * Rate limiting configuration
 */
export const RATE_LIMITS = {
  webhook: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // Max 100 webhook calls per 15 minutes per IP
  },
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 1000, // Max 1000 API calls per 15 minutes per IP
  },
} as const;

/**
 * Validate and sanitize input data
 */
export function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    // Remove potentially dangerous characters
    return input.replace(/[<>\"'&]/g, '');
  }
  
  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }
  
  if (input && typeof input === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      // Only allow alphanumeric keys for security
      if (/^[a-zA-Z0-9_]+$/.test(key)) {
        sanitized[key] = sanitizeInput(value);
      }
    }
    return sanitized;
  }
  
  return input;
}

/**
 * Validate webhook payload structure
 */
export function validateWebhookPayload(payload: any): boolean {
  try {
    // Check required fields
    if (!payload.event || !payload.payment || !payload.timestamp) {
      return false;
    }

    // Validate event type
    const validEvents = ['payment.success', 'payment.failed', 'payment.pending'];
    if (!validEvents.includes(payload.event)) {
      return false;
    }

    // Validate payment object structure
    const payment = payload.payment;
    if (!payment.id || !payment.orderId || typeof payment.amount !== 'number') {
      return false;
    }

    // Validate amount is positive
    if (payment.amount <= 0 || payment.amount > 1000000) {
      return false;
    }

    // Validate currency
    const validCurrencies = ['TRY', 'USD', 'EUR'];
    if (!validCurrencies.includes(payment.currency)) {
      return false;
    }

    // Validate status
    const validStatuses = ['pending', 'success', 'failed', 'cancelled'];
    if (!validStatuses.includes(payload.payment.status)) {
      return false;
    }

    // Validate payment method
    const validMethods = ['card', 'bank'];
    if (!validMethods.includes(payload.payment.paymentMethod)) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Webhook payload validation error:', error);
    return false;
  }
}

/**
 * Generate secure random string
 */
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Validate order ID format
 */
export function validateOrderId(orderId: string): boolean {
  // Order ID should match pattern: ORD-{timestamp}-{random}
  const orderIdPattern = /^ORD-\d{13}-[A-F0-9]{8}$/;
  return orderIdPattern.test(orderId);
}

/**
 * Validate payment ID format
 */
export function validatePaymentId(paymentId: string): boolean {
  // Payment ID should match pattern: PAY-{timestamp}-{random}
  const paymentIdPattern = /^PAY-\d{13}-[A-F0-9]{8}$/;
  return paymentIdPattern.test(paymentId);
}

/**
 * Get client IP address from request
 */
export function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (cfConnectingIP) return cfConnectingIP;
  if (realIP) return realIP;
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown';
  
  return 'unknown';
}

/**
 * Check if request is from allowed origin
 */
export function isAllowedOrigin(origin: string | null, allowedOrigins: string[]): boolean {
  if (!origin) return false;
  return allowedOrigins.some(allowed => {
    if (allowed === '*') return true;
    if (allowed.includes('*')) {
      const pattern = allowed.replace(/\*/g, '.*');
      return new RegExp(`^${pattern}$`).test(origin);
    }
    return origin === allowed;
  });
}

/**
 * Security headers for API responses
 */
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
} as const;

/**
 * Log security events
 */
export function logSecurityEvent(event: string, details: any, request?: NextRequest): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    event,
    details,
    ip: request ? getClientIP(request) : 'unknown',
    userAgent: request?.headers.get('user-agent') || 'unknown',
  };

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.warn('🔒 Security Event:', logEntry);
  }

  // TODO: Send to security monitoring service (Sentry, DataDog, etc.)
  // await sendToSecurityMonitoring(logEntry);
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
}

/**
 * Validate phone number format (basic validation)
 */
export function isValidPhone(phone: string): boolean {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  // Should be 10-15 digits
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Hash sensitive data for logging
 */
export function hashSensitiveData(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 8);
}
