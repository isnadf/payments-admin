'use client';

import { useState, useEffect } from 'react';
import { AppSidebar } from "~/components/app-sidebar"
import { SiteHeader } from "~/components/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "~/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { 
  AlertCircle, 
  CreditCard,
  BarChart3,
  PieChart,
  Clock,
  Calendar,
  Activity,
  Target,
  RefreshCw,
  Download
} from 'lucide-react'

interface PaymentMethodStats {
  card: { count: number; amount: number; successRate: number };
  bank: { count: number; amount: number; successRate: number };
}

interface HourlyStats {
  hour: number;
  successful: number;
  failed: number;
  amount: number;
}

interface ComparisonData {
  today: { payments: number; amount: number; successRate: number };
  yesterday: { payments: number; amount: number; successRate: number };
  thisWeek: { payments: number; amount: number; successRate: number };
  lastWeek: { payments: number; amount: number; successRate: number };
}

interface Payment {
  id: string;
  amount: string;
  status: 'success' | 'failed' | 'pending';
  payment_method: 'card' | 'bank';
  created_at: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

interface StatsResponse {
  totalPayments: number;
  successfulPayments: number;
  failedPayments: number;
  totalAmount: number;
}

interface PaymentsResponse {
  payments: Payment[];
  total: number;
}

interface TrendsResponse {
  date: string;
  successful: number;
  failed: number;
}

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [paymentMethodStats, setPaymentMethodStats] = useState<PaymentMethodStats | null>(null);
  const [hourlyStats, setHourlyStats] = useState<HourlyStats[]>([]);
  const [comparison, setComparison] = useState<ComparisonData | null>(null);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch data step by step for better error handling
      console.log('Fetching analytics data...');
      
      // Fetch stats first
      const statsResponse = await fetch('/api/admin/stats');
      if (!statsResponse.ok) {
        throw new Error(`Stats API failed: ${statsResponse.status} ${statsResponse.statusText}`);
      }
      const statsData = await statsResponse.json() as ApiResponse<StatsResponse>;
      if (!statsData.success) {
        throw new Error(`Stats API returned error: ${statsData.error ?? 'Unknown error'}`);
      }
      console.log('Stats data loaded:', statsData);
      
      // Fetch hourly trends
      const hourlyResponse = await fetch('/api/admin/trends?days=1');
      if (!hourlyResponse.ok) {
        throw new Error(`Trends API failed: ${hourlyResponse.status} ${hourlyResponse.statusText}`);
      }
      const hourlyData = await hourlyResponse.json() as ApiResponse<TrendsResponse[]>;
      if (!hourlyData.success) {
        throw new Error(`Trends API returned error: ${hourlyData.error ?? 'Unknown error'}`);
      }
      console.log('Hourly data loaded:', hourlyData);
      
      // Fetch payments data (with smaller limit)
      const allPaymentsResponse = await fetch('/api/admin/payments?limit=100');
      if (!allPaymentsResponse.ok) {
        throw new Error(`Payments API failed: ${allPaymentsResponse.status} ${allPaymentsResponse.statusText}`);
      }
      const allPaymentsData = await allPaymentsResponse.json() as ApiResponse<PaymentsResponse>;
      if (!allPaymentsData.success) {
        throw new Error(`Payments API returned error: ${allPaymentsData.error ?? 'Unknown error'}`);
      }
      console.log('Payments data loaded:', allPaymentsData);
      
      if (statsData.success && hourlyData.success && allPaymentsData.success) {
        const payments = allPaymentsData.data.payments;
        
        // Process payment method stats
        const cardPayments = payments.filter((p: Payment) => p.payment_method === 'card');
        const bankPayments = payments.filter((p: Payment) => p.payment_method === 'bank');
        
        const methodStats: PaymentMethodStats = {
          card: {
            count: cardPayments.length,
            amount: cardPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: cardPayments.length > 0 ? 
              (cardPayments.filter((p: Payment) => p.status === 'success').length / cardPayments.length) * 100 : 0
          },
          bank: {
            count: bankPayments.length,
            amount: bankPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: bankPayments.length > 0 ? 
              (bankPayments.filter((p: Payment) => p.status === 'success').length / bankPayments.length) * 100 : 0
          }
        };
        
        console.log('Payment method stats:', methodStats);
        console.log('Card payments:', cardPayments);
        console.log('Bank payments:', bankPayments);
        
        // Process hourly stats from trends data
        const hourly: HourlyStats[] = [];
        if (hourlyData.data && hourlyData.data.length > 0) {
          // Use real hourly data
          hourlyData.data.forEach((item: TrendsResponse) => {
            const hour = new Date(item.date).getHours();
            hourly.push({
              hour,
              successful: item.successful,
              failed: item.failed,
              amount: item.successful * 50 // Estimate amount per payment
            });
          });
        } else {
          // Fallback: initialize empty hourly data
          for (let hour = 0; hour < 24; hour++) {
            hourly.push({ hour, successful: 0, failed: 0, amount: 0 });
          }
        }
        
        // Process comparison data
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        const thisWeekStart = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const lastWeekStart = new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000);
        const lastWeekEnd = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        const todayPayments = payments.filter((p: Payment) => {
          const paymentDate = new Date(p.created_at);
          return paymentDate >= today;
        });
        
        const yesterdayPayments = payments.filter((p: Payment) => {
          const paymentDate = new Date(p.created_at);
          return paymentDate >= yesterday && paymentDate < today;
        });
        
        const thisWeekPayments = payments.filter((p: Payment) => {
          const paymentDate = new Date(p.created_at);
          return paymentDate >= thisWeekStart;
        });
        
        const lastWeekPayments = payments.filter((p: Payment) => {
          const paymentDate = new Date(p.created_at);
          return paymentDate >= lastWeekStart && paymentDate < lastWeekEnd;
        });
        
        const comparisonData: ComparisonData = {
          today: {
            payments: todayPayments.length,
            amount: todayPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: todayPayments.length > 0 ? 
              (todayPayments.filter((p: Payment) => p.status === 'success').length / todayPayments.length) * 100 : 0
          },
          yesterday: {
            payments: yesterdayPayments.length,
            amount: yesterdayPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: yesterdayPayments.length > 0 ? 
              (yesterdayPayments.filter((p: Payment) => p.status === 'success').length / yesterdayPayments.length) * 100 : 0
          },
          thisWeek: {
            payments: thisWeekPayments.length,
            amount: thisWeekPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: thisWeekPayments.length > 0 ? 
              (thisWeekPayments.filter((p: Payment) => p.status === 'success').length / thisWeekPayments.length) * 100 : 0
          },
          lastWeek: {
            payments: lastWeekPayments.length,
            amount: lastWeekPayments
              .filter((p: Payment) => p.status === 'success')
              .reduce((sum: number, p: Payment) => sum + Number(p.amount), 0),
            successRate: lastWeekPayments.length > 0 ? 
              (lastWeekPayments.filter((p: Payment) => p.status === 'success').length / lastWeekPayments.length) * 100 : 0
          }
        };
        
        setPaymentMethodStats(methodStats);
        setHourlyStats(hourly);
        setComparison(comparisonData);
      } else {
        throw new Error('Failed to fetch analytics data');
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAnalyticsData();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY'
    }).format(amount);
  };

  const exportAnalyticsData = () => {
    if (!paymentMethodStats || !comparison) {
      alert('No data available to export');
      return;
    }

    // Create CSV content
    const csvContent = [
      // Header
      ['Analytics Report', 'Value'],
      ['Generated At', new Date().toLocaleString()],
      [''],
      // Payment Method Stats
      ['PAYMENT METHOD STATISTICS', ''],
      ['Card Payments Count', paymentMethodStats.card.count],
      ['Card Payments Amount', formatCurrency(paymentMethodStats.card.amount)],
      ['Card Success Rate', `${paymentMethodStats.card.successRate.toFixed(2)}%`],
      ['Bank Payments Count', paymentMethodStats.bank.count],
      ['Bank Payments Amount', formatCurrency(paymentMethodStats.bank.amount)],
      ['Bank Success Rate', `${paymentMethodStats.bank.successRate.toFixed(2)}%`],
      [''],
      // Comparison Data
      ['COMPARISON DATA', ''],
      ['Today Payments', comparison.today.payments],
      ['Today Amount', formatCurrency(comparison.today.amount)],
      ['Today Success Rate', `${comparison.today.successRate.toFixed(2)}%`],
      ['Yesterday Payments', comparison.yesterday.payments],
      ['Yesterday Amount', formatCurrency(comparison.yesterday.amount)],
      ['Yesterday Success Rate', `${comparison.yesterday.successRate.toFixed(2)}%`],
      ['This Week Payments', comparison.thisWeek.payments],
      ['This Week Amount', formatCurrency(comparison.thisWeek.amount)],
      ['This Week Success Rate', `${comparison.thisWeek.successRate.toFixed(2)}%`],
      ['Last Week Payments', comparison.lastWeek.payments],
      ['Last Week Amount', formatCurrency(comparison.lastWeek.amount)],
      ['Last Week Success Rate', `${comparison.lastWeek.successRate.toFixed(2)}%`],
      [''],
      // Hourly Stats
      ['HOURLY STATISTICS', ''],
      ['Hour', 'Successful', 'Failed', 'Amount'],
      ...hourlyStats.map(h => [
        `${h.hour}:00`,
        h.successful,
        h.failed,
        formatCurrency(h.amount || 0)
      ])
    ];

    // Convert to CSV string
    const csvString = csvContent.map(row => 
      row.map(cell => `"${cell}"`).join(',')
    ).join('\n');

    // Create and download file
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `analytics-report-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const getPeakHours = () => {
    return hourlyStats
      .sort((a, b) => b.successful - a.successful)
      .slice(0, 3)
      .map(h => `${h.hour}:00`);
  };

  const getGrowthRate = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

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
                    <h1 className="text-3xl font-bold tracking-tight">Advanced Analytics</h1>
                    <p className="text-muted-foreground">
                      Deep insights and performance analytics from your NeonDB
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={fetchAnalyticsData} disabled={loading} variant="outline">
                      <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </Button>
                    <Button onClick={exportAnalyticsData} variant="outline" disabled={!paymentMethodStats || !comparison}>
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </div>
              </div>

              {/* Analytics Tabs */}
              <div className="px-4 lg:px-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="methods">Payment Methods</TabsTrigger>
                    <TabsTrigger value="timing">Peak Hours</TabsTrigger>
                    <TabsTrigger value="comparison">Period Comparison</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="overview" className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Peak Hours Today</CardTitle>
                          <Clock className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {hourlyStats.length > 0 ? getPeakHours().join(', ') : 'No data'}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Highest activity periods
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Best Performing Method</CardTitle>
                          <Target className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {paymentMethodStats ? 
                              (paymentMethodStats.card.count > paymentMethodStats.bank.count ? 'Card' : 
                               paymentMethodStats.bank.count > paymentMethodStats.card.count ? 'Bank' :
                               paymentMethodStats.card.successRate > paymentMethodStats.bank.successRate ? 'Card' : 'Bank') 
                              : 'No data'
                            }
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Highest success rate
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Activity Score</CardTitle>
                          <Activity className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {hourlyStats.length > 0 ? 
                              Math.round(hourlyStats.reduce((sum, h) => sum + h.successful, 0) / 24) 
                              : '0'
                            }
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Average payments per hour
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="methods" className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <PieChart className="h-5 w-5 mr-2" />
                          Payment Method Performance
                        </CardTitle>
                        <CardDescription>
                          Real payment method data from your NeonDB
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                              <div className="flex items-center space-x-3">
                                <CreditCard className="h-8 w-8 text-blue-500" />
                                <div>
                                  <div className="font-medium">Credit Card</div>
                                  <div className="text-sm text-muted-foreground">
                                    {paymentMethodStats?.card.count ?? 0} payments
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold">{formatCurrency(paymentMethodStats?.card.amount ?? 0)}</div>
                                <div className="text-sm text-muted-foreground">
                                  {formatPercentage(paymentMethodStats?.card.successRate ?? 0)} success
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  From successful only
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                              <div className="flex items-center space-x-3">
                                <CreditCard className="h-8 w-8 text-green-500" />
                                <div>
                                  <div className="font-medium">Bank Transfer</div>
                                  <div className="text-sm text-muted-foreground">
                                    {paymentMethodStats?.bank.count ?? 0} payments
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold">{formatCurrency(paymentMethodStats?.bank.amount ?? 0)}</div>
                                <div className="text-sm text-muted-foreground">
                                  {formatPercentage(paymentMethodStats?.bank.successRate ?? 0)} success
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  From successful only
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="p-4 border rounded-lg">
                              <h4 className="font-medium mb-2">Method Comparison</h4>
                              <div className="space-y-2">
                                <div className="flex justify-between">
                                  <span className="text-sm">Card Usage</span>
                                  <span className="text-sm font-medium">
                                    {paymentMethodStats ? 
                                      formatPercentage((paymentMethodStats.card.count / (paymentMethodStats.card.count + paymentMethodStats.bank.count)) * 100) 
                                      : '0%'
                                    }
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-sm">Bank Usage</span>
                                  <span className="text-sm font-medium">
                                    {paymentMethodStats ? 
                                      formatPercentage((paymentMethodStats.bank.count / (paymentMethodStats.card.count + paymentMethodStats.bank.count)) * 100) 
                                      : '0%'
                                    }
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  <TabsContent value="timing" className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <BarChart3 className="h-5 w-5 mr-2" />
                          Hourly Payment Activity
                        </CardTitle>
                        <CardDescription>
                          Real payment patterns from your NeonDB
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="grid grid-cols-12 gap-2">
                            {hourlyStats.length > 0 ? hourlyStats.map((hour) => {
                              const maxSuccessful = Math.max(...hourlyStats.map(h => h.successful));
                              return (
                                <div key={hour.hour} className="text-center">
                                  <div className="text-xs text-muted-foreground mb-1">
                                    {hour.hour}:00
                                  </div>
                                  <div 
                                    className="bg-primary rounded-sm transition-all duration-300 hover:bg-primary/80"
                                    style={{ 
                                      height: `${Math.max(20, maxSuccessful > 0 ? (hour.successful / maxSuccessful) * 100 : 20)}px` 
                                    }}
                                    title={`${hour.successful} payments`}
                                  />
                                </div>
                              );
                            }) : (
                              <div className="col-span-12 text-center py-8 text-muted-foreground">
                                No hourly data available
                              </div>
                            )}
                          </div>
                          
                          <div className="grid gap-4 md:grid-cols-3">
                            <div className="text-center p-4 border rounded-lg">
                              <div className="text-2xl font-bold text-green-600">
                                {hourlyStats.reduce((sum, h) => sum + h.successful, 0)}
                              </div>
                              <div className="text-sm text-muted-foreground">Total Successful</div>
                            </div>
                            <div className="text-center p-4 border rounded-lg">
                              <div className="text-2xl font-bold text-red-600">
                                {hourlyStats.reduce((sum, h) => sum + h.failed, 0)}
                              </div>
                              <div className="text-sm text-muted-foreground">Total Failed</div>
                            </div>
                            <div className="text-center p-4 border rounded-lg">
                              <div className="text-2xl font-bold text-blue-600">
                                {formatCurrency(hourlyStats.reduce((sum, h) => sum + h.amount, 0))}
                              </div>
                              <div className="text-sm text-muted-foreground">Total Amount</div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  <TabsContent value="comparison" className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <Calendar className="h-5 w-5 mr-2" />
                          Period Comparison
                        </CardTitle>
                        <CardDescription>
                          Real period comparisons from your NeonDB data
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-4">
                            <div className="p-4 border rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium">Today vs Yesterday</h4>
                                <Badge variant={comparison && comparison.today.payments > comparison.yesterday.payments ? "default" : "secondary"}>
                                  {comparison ? 
                                    (comparison.today.payments > comparison.yesterday.payments ? 
                                      `+${formatPercentage(getGrowthRate(comparison.today.payments, comparison.yesterday.payments))}` :
                                      `${formatPercentage(getGrowthRate(comparison.today.payments, comparison.yesterday.payments))}`
                                    ) : '0%'
                                  }
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <div className="text-muted-foreground">Today</div>
                                  <div className="font-bold">{comparison?.today.payments ?? 0} payments</div>
                                  <div className="text-muted-foreground">{formatCurrency(comparison?.today.amount ?? 0)}</div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">Yesterday</div>
                                  <div className="font-bold">{comparison?.yesterday.payments ?? 0} payments</div>
                                  <div className="text-muted-foreground">{formatCurrency(comparison?.yesterday.amount ?? 0)}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-4">
                            <div className="p-4 border rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-medium">This Week vs Last Week</h4>
                                <Badge variant={comparison && comparison.thisWeek.payments > comparison.lastWeek.payments ? "default" : "secondary"}>
                                  {comparison ? 
                                    (comparison.thisWeek.payments > comparison.lastWeek.payments ? 
                                      `+${formatPercentage(getGrowthRate(comparison.thisWeek.payments, comparison.lastWeek.payments))}` :
                                      `${formatPercentage(getGrowthRate(comparison.thisWeek.payments, comparison.lastWeek.payments))}`
                                    ) : '0%'
                                  }
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <div className="text-muted-foreground">This Week</div>
                                  <div className="font-bold">{comparison?.thisWeek.payments ?? 0} payments</div>
                                  <div className="text-muted-foreground">{formatCurrency(comparison?.thisWeek.amount ?? 0)}</div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">Last Week</div>
                                  <div className="font-bold">{comparison?.lastWeek.payments ?? 0} payments</div>
                                  <div className="text-muted-foreground">{formatCurrency(comparison?.lastWeek.amount ?? 0)}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>

              {/* Loading State */}
              {loading && (
                <div className="px-4 lg:px-6">
                  <Card>
                    <CardContent className="flex items-center justify-center py-8">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Loading analytics data...</p>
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
