'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { AlertCircle, RefreshCw, Filter, Download } from 'lucide-react'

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

function PaymentDashboardContent() {
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get('status');
  
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);
  const [activeTab, setActiveTab] = useState(statusFilter || 'all');

  const fetchPaymentData = async (page: number = 1, status?: string) => {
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
        throw new Error(data.error ?? 'Failed to fetch payment data');
      }
    } catch (err) {
      console.error('Failed to fetch payment data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch payment data');
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPaymentData(1, statusFilter);
  }, [statusFilter]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    void fetchPaymentData(1, tab === 'all' ? undefined : tab);
  };

  const handleExportCSV = () => {
    // Create CSV content from payment data
    const headers = ['Order ID', 'Amount', 'Currency', 'Status', 'Payment Method', 'Created At', 'Customer Info'];
    const csvContent = [
      headers.join(','),
      ...payments.map(payment => [
        payment.orderId,
        payment.amount,
        payment.currency,
        payment.status,
        payment.paymentMethod,
        new Date(payment.createdAt).toISOString(),
        payment.customerInfo?.name || ''
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${activeTab}-${new Date().toISOString().split('T')[0]}.csv`;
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
      cancelled: 0,
      total: payments.length
    };
    
    payments.forEach(payment => {
      counts[payment.status]++;
    });
    
    return counts;
  };

  const getTotalAmount = () => {
    return payments
      .filter(p => p.status === 'success')
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const statusCounts = getStatusCounts();
  const totalAmount = getTotalAmount();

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
                    <h1 className="text-3xl font-bold tracking-tight">Payment Dashboard</h1>
                    <p className="text-muted-foreground">
                      Manage and monitor all payments from your NeonDB
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={() => fetchPaymentData(currentPage, activeTab === 'all' ? undefined : activeTab)} disabled={loading}>
                      <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                    <Button onClick={handleExportCSV} disabled={payments.length === 0} variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </div>
              </div>

              {/* Payment Summary Cards */}
              <div className="px-4 lg:px-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
                      <Badge variant="outline">{statusCounts.total}</Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{totalPayments.toLocaleString()}</div>
                      <p className="text-xs text-muted-foreground">
                        In database
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Successful</CardTitle>
                      <Badge className="bg-green-500">{statusCounts.success}</Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{statusCounts.success}</div>
                      <p className="text-xs text-muted-foreground">
                        {totalPayments > 0 ? ((statusCounts.success / totalPayments) * 100).toFixed(1) : 0}% of total
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Failed</CardTitle>
                      <Badge variant="destructive">{statusCounts.failed}</Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{statusCounts.failed}</div>
                      <p className="text-xs text-muted-foreground">
                        {totalPayments > 0 ? ((statusCounts.failed / totalPayments) * 100).toFixed(1) : 0}% of total
                      </p>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                      <Badge className="bg-blue-500">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(totalAmount)}
                      </Badge>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(totalAmount)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        From successful payments
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Payment Filter Tabs */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Filter className="h-5 w-5 mr-2" />
                      Payment Filter
                    </CardTitle>
                    <CardDescription>
                      Filter payments by status - Current page: {currentPage} of {totalPages}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs value={activeTab} onValueChange={handleTabChange}>
                      <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="all">All ({totalPayments.toLocaleString()})</TabsTrigger>
                        <TabsTrigger value="success">Successful ({statusCounts.success})</TabsTrigger>
                        <TabsTrigger value="failed">Failed ({statusCounts.failed})</TabsTrigger>
                        <TabsTrigger value="pending">Pending ({statusCounts.pending})</TabsTrigger>
                        <TabsTrigger value="cancelled">Cancelled ({statusCounts.cancelled})</TabsTrigger>
                      </TabsList>
                    </Tabs>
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
                        Showing page {currentPage} of {totalPages} | Total: {totalPayments.toLocaleString()} payments
                      </div>
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => fetchPaymentData(currentPage - 1, activeTab === 'all' ? undefined : activeTab)}
                          disabled={currentPage === 1 || loading}
                        >
                          Previous
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => fetchPaymentData(currentPage + 1, activeTab === 'all' ? undefined : activeTab)}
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
                        <p className="text-muted-foreground">Loading payment data...</p>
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

export default function PaymentDashboardPage() {
  return (
    <Suspense fallback={
      <SidebarProvider>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 flex-col">
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <div className="px-4 lg:px-6">
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">Loading payment dashboard...</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    }>
      <PaymentDashboardContent />
    </Suspense>
  );
}
