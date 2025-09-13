import { NextRequest, NextResponse } from 'next/server';
import { db } from '~/server/db';
import { SECURITY_HEADERS, getClientIP, logSecurityEvent } from '~/lib/security';

export async function GET(request: NextRequest) {
  try {
    // Get stats directly from Neon database using Prisma
    const [total, successful, failed, cancelled] = await Promise.all([
      db.payments.count(),
      db.payments.count({ where: { status: 'success' } }),
      db.payments.count({ where: { status: 'failed' } }),
      db.payments.count({ where: { status: 'cancelled' } }),
    ]);

    const totalAmount = await db.payments.aggregate({
      _sum: { amount: true },
      where: { status: 'success' },
    });

    const stats = {
      totalPayments: total,
      totalAmount: Number(totalAmount._sum.amount ?? 0),
      successfulPayments: successful,
      failedPayments: failed,
      cancelledPayments: cancelled,
      averageAmount: successful > 0 ? Number(totalAmount._sum.amount ?? 0) / successful : 0,
      successRate: total > 0 ? (successful / total) * 100 : 0,
    };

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
