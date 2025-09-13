import { NextRequest, NextResponse } from 'next/server';
import { db } from '~/server/db';
import { SECURITY_HEADERS, getClientIP, logSecurityEvent, validateOrderId } from '~/lib/security';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params;

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // Validate order ID format for security
    if (!validateOrderId(orderId)) {
      logSecurityEvent('invalid_order_id_format', { 
        orderId,
        clientIP: getClientIP(request)
      }, request);
      return NextResponse.json(
        { error: 'Invalid order ID format' },
        { status: 400, headers: SECURITY_HEADERS }
      );
    }

    // Get payment directly from Neon database
    const payment = await db.payments.findUnique({
      where: { order_id: orderId },
    });

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404, headers: SECURITY_HEADERS }
      );
    }

    return NextResponse.json({
      success: true,
      data: payment,
    }, { 
      status: 200, 
      headers: SECURITY_HEADERS 
    });
  } catch (error) {
    console.error('Error fetching payment:', error);
    logSecurityEvent('admin_api_error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      clientIP: getClientIP(request),
      endpoint: 'GET /api/admin/payments/[orderId]'
    }, request);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
