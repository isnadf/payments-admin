'use client';

import { useState, useEffect } from 'react';
import { AppSidebar } from "~/components/app-sidebar"
import { SiteHeader } from "~/components/site-header"
import { PaymentDataTable } from "~/components/payment-data-table"
import {
  SidebarInset,
  SidebarProvider,
} from "~/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { Button } from "~/components/ui/button"
import { Badge } from "~/components/ui/badge"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { AlertCircle, Download, FileText, Calendar } from 'lucide-react'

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
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  error?: string;
}

export default function ReportsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);

  const fetchReportsData = async (page: number = 1, status?: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50'
      });
      
      if (status && status !== 'all') {
        params.append('status', status);
      }
      
      const response = await fetch(`/api/admin/payments?${params.toString()}`);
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
        setCurrentPage(data.data.pagination.page);
        setTotalPages(data.data.pagination.totalPages);
        setTotalPayments(data.data.pagination.total);
      } else {
        throw new Error(data.error ?? 'Failed to fetch payment reports');
      }
    } catch (err) {
      console.error('Failed to fetch payment reports:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch payment data');
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchReportsData();
  }, []);

  const handleExportCSV = () => {
    // Create CSV content from payment data
    const headers = ['Order ID', 'Amount', 'Currency', 'Status', 'Payment Method', 'Created At', 'Updated At'];
    const csvContent = [
      headers.join(','),
      ...payments.map(payment => [
        payment.orderId,
        payment.amount,
        payment.currency,
        payment.status,
        payment.paymentMethod,
        new Date(payment.createdAt).toISOString(),
        new Date(payment.updatedAt).toISOString()
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-reports-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusCounts = () => {
    const counts = {
      success: 0,
      failed: 0,
      pending: 0,
      cancelled: 0
    };
    
    payments.forEach(payment => {
      counts[payment.status]++;
    });
    
    return counts;
  };

  const statusCounts = getStatusCounts();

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
              
              {/* Error Alert */}
              {error && (
                <div className="px-4 lg:px-6">
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      {error}
                    </AlertDescription>
                  </Alert>
                </div>
              )}
              
              {/* Page Header */}
              <div className="px-4 lg:px-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">Payment Reports</h1>
                    <p className="text-muted-foreground">
                      Detailed payment reports from your NeonDB
                    </p>
                  </div>
                  <Button onClick={handleExportCSV} disabled={payments.length === 0}>
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>

              {/* Report Summary */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Report Summary</CardTitle>
                    <CardDescription>
                      Current page: {currentPage} of {totalPages} | Total records: {totalPayments.toLocaleString()}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-4">
                      <div className="flex items-center space-x-2">
                        <Badge variant="default" className="bg-green-500">
                          {statusCounts.success}
                        </Badge>
                        <span className="text-sm">Successful</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="destructive">
                          {statusCounts.failed}
                        </Badge>
                        <span className="text-sm">Failed</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="secondary">
                          {statusCounts.pending}
                        </Badge>
                        <span className="text-sm">Pending</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">
                          {statusCounts.cancelled}
                        </Badge>
                        <span className="text-sm">Cancelled</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Payment Data Table */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Payment Transactions</CardTitle>
                    <CardDescription>
                      Real payment data from your NeonDB payments table
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PaymentDataTable data={payments} loading={loading} />
                  </CardContent>
                </Card>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-4 lg:px-6">
                  <Card>
                    <CardContent className="flex items-center justify-between py-4">
                      <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => fetchReportsData(currentPage - 1)}
                          disabled={currentPage === 1 || loading}
                        >
                          Previous
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => fetchReportsData(currentPage + 1)}
                          disabled={currentPage === totalPages || loading}
                        >
                          Next
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Loading State */}
              {loading && (
                <div className="px-4 lg:px-6">
                  <Card>
                    <CardContent className="flex items-center justify-center py-8">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading payment reports...</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
