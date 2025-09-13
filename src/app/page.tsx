'use client';

import { useState, useEffect } from 'react';
import { AppSidebar } from "~/components/app-sidebar"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { PaymentDataTable } from "~/components/payment-data-table"
import { SectionCards } from "~/components/section-cards"
import { SiteHeader } from "~/components/site-header"
import { PaymentNotification, usePaymentStatus } from "~/components/payment-notification"
import {
  SidebarInset,
  SidebarProvider,
} from "~/components/ui/sidebar"
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from "~/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert'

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
  paymentGatewayResponse?: Record<string, unknown>;
  customerInfo?: {
    name?: string;
  };
}

interface ApiResponse {
  success: boolean;
  data: {
    payments: Array<{
      id: string;
      order_id: string;
      amount: number;
      currency: string;
      status: string;
      payment_method: string;
      created_at: string | null;
      updated_at: string | null;
      success_at: string | null;
      fail_at: string | null;
      payment_gateway_response: Record<string, unknown> | null;
      customer_info: string | null;
    }>;
  };
  error?: string;
}

export default function Home() {
  const paymentStatus = usePaymentStatus();
  const [retryCount, setRetryCount] = useState(0);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch('/api/admin/payments?page=1&limit=50');
      const data = await response.json() as ApiResponse;
      
      if (data.success) {
        // Transform the data to match the expected format
        const formattedPayments: PaymentRecord[] = data.data.payments.map((payment) => ({
          id: payment.id,
          orderId: payment.order_id,
          amount: Number(payment.amount),
          currency: payment.currency,
          status: payment.status as 'pending' | 'success' | 'failed' | 'cancelled',
          paymentMethod: payment.payment_method as 'card' | 'bank',
          createdAt: payment.created_at ? new Date(payment.created_at).toISOString() : new Date().toISOString(),
          updatedAt: payment.updated_at ? new Date(payment.updated_at).toISOString() : new Date().toISOString(),
          successAt: payment.success_at ? new Date(payment.success_at).toISOString() : undefined,
          failAt: payment.fail_at ? new Date(payment.fail_at).toISOString() : undefined,
          paymentGatewayResponse: payment.payment_gateway_response ?? undefined,
          customerInfo: payment.customer_info ? { name: payment.customer_info } : undefined,
        }));
        
        setPayments(formattedPayments);
        setRetryCount(0);
      } else {
        throw new Error(data.error ?? 'Failed to fetch payments');
      }
    } catch (err) {
      console.error('Failed to fetch payments:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch payment data';
      setError(errorMessage);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    void fetchPayments();
  };

  useEffect(() => {
    void fetchPayments();
  }, []);

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              {/* Payment Notification */}
              {paymentStatus && (
                <div className="px-4 lg:px-6">
                  <PaymentNotification {...paymentStatus} />
                </div>
              )}
              
              {/* Error Alert */}
              {error && (
                <div className="px-4 lg:px-6">
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Database Connection Error</AlertTitle>
                    <AlertDescription className="mt-2">
                      {error}
                      {retryCount > 0 && (
                        <span className="block mt-1 text-sm">
                          Retry attempt: {retryCount}
                        </span>
                      )}
                    </AlertDescription>
                    <div className="mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleRetry}
                        disabled={loading}
                      >
                        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Retry Connection
                      </Button>
                    </div>
                  </Alert>
                </div>
              )}
              
              {/* Dashboard Cards */}
              <SectionCards />
              
              {/* Chart */}
              <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div>
              
              {/* Payment Data Table */}
              <div className="px-4 lg:px-6">
                <PaymentDataTable data={payments} loading={loading} />
              </div>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
