import { NextRequest, NextResponse } from 'next/server';
import { paymentLogger } from '~/lib/payment-logger';
import { SECURITY_HEADERS, getClientIP, logSecurityEvent } from '~/lib/security';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status') as 'pending' | 'success' | 'failed' | 'cancelled' | undefined;
    const paymentMethod = searchParams.get('paymentMethod') as 'card' | 'bank' | undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    // Validate parameters
    if (page < 1) {
      return NextResponse.json(
        { error: 'Page must be greater than 0' },
        { status: 400 }
      );
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: 'Limit must be between 1 and 100' },
        { status: 400 }
      );
    }

    // Get payments with filters
    const result = await paymentLogger.getPayments({
      page,
      limit,
      status,
      paymentMethod,
      startDate,
      endDate,
    });

    return NextResponse.json({
      success: true,
      data: result,
    }, { 
      status: 200, 
      headers: SECURITY_HEADERS 
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    logSecurityEvent('admin_api_error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      clientIP: getClientIP(request),
      endpoint: 'GET /api/admin/payments'
    }, request);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
