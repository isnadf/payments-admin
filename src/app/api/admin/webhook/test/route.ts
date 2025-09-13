import { NextRequest, NextResponse } from 'next/server';
import { webhookService } from '~/lib/webhook-service';

export async function POST(request: NextRequest) {
  try {
    const result = await webhookService.testWebhook();

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Webhook test successful',
        data: {
          responseTime: result.responseTime,
        },
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          message: 'Webhook test failed',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Error testing webhook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
