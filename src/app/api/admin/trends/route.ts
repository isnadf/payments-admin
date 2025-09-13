import { NextRequest, NextResponse } from 'next/server';
import { db } from '~/server/db';
import { SECURITY_HEADERS, getClientIP, logSecurityEvent } from '~/lib/security';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '90');
    
    // Calculate the start date based on the number of days
    const startDate = new Date();
    if (days === 1) {
      // For "Full Day" view, get only TODAY's data
      startDate.setHours(0, 0, 0, 0); // Start of today
    } else {
      startDate.setDate(startDate.getDate() - days);
    }
    
    // Get all payments for the time period
    const allPayments = await db.payments.findMany({
      where: {
        created_at: {
          gte: startDate,
        },
      },
      select: {
        created_at: true,
        status: true,
      },
    });

    let chartData: Array<{ date: string; successful: number; failed: number; cancelled: number }>;

    if (days === 1) {
      // For full day view, group by hour
      const hourlyTrends: Record<string, { successful: number; failed: number; cancelled: number }> = {};
      
      // Initialize all hours in the day (0-23)
      for (let hour = 0; hour < 24; hour++) {
        const hourKey = hour.toString().padStart(2, '0');
        hourlyTrends[hourKey] = { successful: 0, failed: 0, cancelled: 0 };
      }

      // Fill in the actual data by grouping payments by hour and status
      allPayments.forEach(payment => {
        const hour = payment.created_at.getHours().toString().padStart(2, '0');
        if (hourlyTrends[hour] !== undefined) {
          if (payment.status === 'success') {
            hourlyTrends[hour].successful += 1;
          } else if (payment.status === 'failed') {
            hourlyTrends[hour].failed += 1;
          } else if (payment.status === 'cancelled') {
            hourlyTrends[hour].cancelled += 1;
          }
        }
      });

      // Convert to array format for the chart
      chartData = Object.entries(hourlyTrends)
        .map(([hour, counts]) => ({
          date: `2024-01-01T${hour}:00:00.000Z`, // Use a consistent date for hourly display
          successful: counts.successful,
          failed: counts.failed,
          cancelled: counts.cancelled,
        }))
        .sort((a, b) => parseInt(a.date.split('T')[1].split(':')[0]) - parseInt(b.date.split('T')[1].split(':')[0]));
    } else {
      // For multi-day view, group by date
      const dailyTrends: Record<string, { successful: number; failed: number; cancelled: number }> = {};
      
      // Initialize all dates in the range
      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateKey = date.toISOString().split('T')[0];
        dailyTrends[dateKey] = { successful: 0, failed: 0, cancelled: 0 };
      }

      // Fill in the actual data by grouping payments by date and status
      allPayments.forEach(payment => {
        const dateKey = payment.created_at.toISOString().split('T')[0];
        if (dailyTrends[dateKey] !== undefined) {
          if (payment.status === 'success') {
            dailyTrends[dateKey].successful += 1;
          } else if (payment.status === 'failed') {
            dailyTrends[dateKey].failed += 1;
          } else if (payment.status === 'cancelled') {
            dailyTrends[dateKey].cancelled += 1;
          }
        }
      });

      // Convert to array format for the chart
      chartData = Object.entries(dailyTrends)
        .map(([date, counts]) => ({
          date: `${date}T00:00:00.000Z`,
          successful: counts.successful,
          failed: counts.failed,
          cancelled: counts.cancelled,
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }

    return NextResponse.json({
      success: true,
      data: chartData,
    }, { 
      status: 200, 
      headers: SECURITY_HEADERS 
    });
  } catch (error) {
    console.error('Error fetching payment trends:', error);
    logSecurityEvent('admin_api_error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      clientIP: getClientIP(request),
      endpoint: 'GET /api/admin/trends'
    }, request);
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: SECURITY_HEADERS }
    );
  }
}
