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
import { fetchPayments, type PaymentRecord } from '~/lib/payment-api'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert'

export default function Home() {
  const paymentStatus = usePaymentStatus();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const fetchPaymentData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check if API URL is configured
      const apiUrl = process.env.NEXT_PUBLIC_PALESTINIAN_FUND_URL;
      if (!apiUrl) {
        throw new Error('Payment API URL is not configured. Please set NEXT_PUBLIC_PALESTINIAN_FUND_URL environment variable.');
      }
      
      const data = await fetchPayments({ page: 1, limit: 50 });
      setPayments(data.payments);
      setRetryCount(0); // Reset retry count on success
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch payment data';
      setError(errorMessage);
      setPayments([]); // Clear any existing data
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    void fetchPaymentData();
  };

  useEffect(() => {
    void fetchPaymentData();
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
                    <AlertTitle>Connection Error</AlertTitle>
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
