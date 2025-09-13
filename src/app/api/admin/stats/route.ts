import { NextRequest, NextResponse } from 'next/server';
import { paymentLogger } from '~/lib/payment-logger';
import { SECURITY_HEADERS, getClientIP, logSecurityEvent } from '~/lib/security';

export async function GET(request: NextRequest) {
  try {
    const stats = await paymentLogger.getPaymentStats();

    return NextResponse.json({
      success: true,
      data: stats,
    }, { 
      status: 200, 
      headers: SECURITY_HEADERS 
    });
  } catch (error) {
    console.error('Error fetching payment stats:', error);
    logSecurityEvent('admin_api_error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      clientIP: getClientIP(request),
      endpoint: 'GET /api/admin/stats'
    }, request);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
