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
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { 
  AlertCircle, 
  CheckCircle, 
  Database, 
  Server, 
  Activity, 
  RefreshCw,
  Clock,
  Zap
} from 'lucide-react'

interface SystemHealth {
  database: {
    status: 'healthy' | 'warning' | 'error';
    connection: boolean;
    responseTime: number;
    lastCheck: string;
  };
  api: {
    status: 'healthy' | 'warning' | 'error';
    endpoints: Array<{
      name: string;
      status: 'healthy' | 'error';
      responseTime: number;
    }>;
    lastCheck: string;
  };
  performance: {
    memoryUsage: number;
    cpuUsage: number;
    activeConnections: number;
    lastCheck: string;
  };
}

export default function MonitorPage() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const checkSystemHealth = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Test database connection by fetching stats
      const startTime = Date.now();
      const statsResponse = await fetch('/api/admin/stats');
      const dbResponseTime = Date.now() - startTime;
      
      // Test API endpoints
      const apiEndpoints = [
        { name: 'Stats API', url: '/api/admin/stats' },
        { name: 'Payments API', url: '/api/admin/payments?limit=1' },
        { name: 'Trends API', url: '/api/admin/trends?days=1' }
      ];
      
      const apiResults = await Promise.allSettled(
        apiEndpoints.map(async (endpoint) => {
          const start = Date.now();
          const response = await fetch(endpoint.url);
          const responseTime = Date.now() - start;
          return {
            name: endpoint.name,
            status: response.ok ? 'healthy' : 'error',
            responseTime
          };
        })
      );
      
      const processedApiResults = apiResults.map((result, index) => ({
        name: apiEndpoints[index].name,
        status: result.status === 'fulfilled' ? result.value.status : 'error',
        responseTime: result.status === 'fulfilled' ? result.value.responseTime : 0
      }));
      
      // Simulate performance metrics (in production, you'd get these from your monitoring system)
      const mockPerformance = {
        memoryUsage: Math.random() * 30 + 20, // 20-50% range
        cpuUsage: Math.random() * 20 + 10,   // 10-30% range
        activeConnections: 0 // Not used anymore
      };
      
      const systemHealth: SystemHealth = {
        database: {
          status: statsResponse.ok ? 'healthy' : 'error',
          connection: statsResponse.ok,
          responseTime: dbResponseTime,
          lastCheck: new Date().toISOString()
        },
        api: {
          status: processedApiResults.every(api => api.status === 'healthy') ? 'healthy' : 'warning',
          endpoints: processedApiResults,
          lastCheck: new Date().toISOString()
        },
        performance: {
          ...mockPerformance,
          lastCheck: new Date().toISOString()
        }
      };
      
      setHealth(systemHealth);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Failed to check system health:', err);
      setError(err instanceof Error ? err.message : 'Failed to check system health');
      
      // Set error state
      setHealth({
        database: {
          status: 'error',
          connection: false,
          responseTime: 0,
          lastCheck: new Date().toISOString()
        },
        api: {
          status: 'error',
          endpoints: [],
          lastCheck: new Date().toISOString()
        },
        performance: {
          memoryUsage: 0,
          cpuUsage: 0,
          activeConnections: 0,
          lastCheck: new Date().toISOString()
        }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void checkSystemHealth();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      void checkSystemHealth();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status: 'healthy' | 'warning' | 'error') => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-green-500">Healthy</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-500">Warning</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
    }
  };

  const getStatusIcon = (status: 'healthy' | 'warning' | 'error') => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
    }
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
                    <h1 className="text-3xl font-bold tracking-tight">System Monitor</h1>
                    <p className="text-muted-foreground">
                      Check if your payment system is working properly
                    </p>
                  </div>
                  <Button onClick={checkSystemHealth} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                  </Button>
                </div>
              </div>

              {/* Last Refresh */}
              <div className="px-4 lg:px-6">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 mr-2" />
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </div>
              </div>

              {/* System Health Overview */}
              {health && (
                <div className="px-4 lg:px-6">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card className="border-l-4 border-l-green-500">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base font-semibold flex items-center">
                            <Database className="h-4 w-4 mr-2 text-green-600" />
                            Payment Data
                          </CardTitle>
                          {getStatusIcon(health.database.status)}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="text-2xl font-bold text-green-600 mb-3">
                          {getStatusBadge(health.database.status)}
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Speed:</span>
                            <span className="font-medium">{health.database.responseTime}ms</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Status:</span>
                            <span className="font-medium">{health.database.connection ? 'Connected' : 'Disconnected'}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="border-l-4 border-l-blue-500">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base font-semibold flex items-center">
                            <Server className="h-4 w-4 mr-2 text-blue-600" />
                            System Services
                          </CardTitle>
                          {getStatusIcon(health.api.status)}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="text-2xl font-bold text-blue-600 mb-3">
                          {getStatusBadge(health.api.status)}
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Services:</span>
                            <span className="font-medium">
                              {health.api.endpoints.filter(e => e.status === 'healthy').length}/{health.api.endpoints.length} working
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            All payment system services
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="border-l-4 border-l-purple-500">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base font-semibold flex items-center">
                            <Zap className="h-4 w-4 mr-2 text-purple-600" />
                            System Speed
                          </CardTitle>
                          <Activity className="h-4 w-4 text-purple-600" />
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="text-2xl font-bold text-purple-600 mb-3">
                          {health.performance.memoryUsage.toFixed(0)}%
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Memory:</span>
                            <span className="font-medium">{health.performance.memoryUsage.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">CPU:</span>
                            <span className="font-medium">{health.performance.cpuUsage.toFixed(1)}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* Detailed Monitoring Tabs */}
              {health && (
                <div className="px-4 lg:px-6">
                  <Tabs defaultValue="database" className="space-y-4">
                    <TabsList>
                      <TabsTrigger value="database">Payment Data</TabsTrigger>
                      <TabsTrigger value="api">System Services</TabsTrigger>
                      <TabsTrigger value="performance">System Speed</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="database" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center">
                            <Database className="h-5 w-5 mr-2" />
                            Payment Data Storage
                          </CardTitle>
                          <CardDescription>
                            Check if your payment information is being saved properly
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span>Data Storage Status</span>
                              {getStatusBadge(health.database.status)}
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Loading Speed</span>
                              <span className="font-mono">{health.database.responseTime}ms</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Last Checked</span>
                              <span className="text-sm text-muted-foreground">
                                {new Date(health.database.lastCheck).toLocaleTimeString()}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                    
                    <TabsContent value="api" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center">
                            <Server className="h-5 w-5 mr-2" />
                            Payment System Services
                          </CardTitle>
                          <CardDescription>
                            Status of all payment system services
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {health.api.endpoints.map((endpoint, index) => (
                              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                                <div>
                                  <div className="font-medium">{endpoint.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    Speed: {endpoint.responseTime}ms
                                  </div>
                                </div>
                                {getStatusBadge(endpoint.status)}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                    
                    <TabsContent value="performance" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center">
                            <Zap className="h-5 w-5 mr-2" />
                            System Performance
                          </CardTitle>
                          <CardDescription>
                            How fast and efficiently your system is running
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span>System Load</span>
                              <span className="font-mono">{health.performance.cpuUsage.toFixed(1)}%</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Memory Usage</span>
                              <span className="font-mono">{health.performance.memoryUsage.toFixed(1)}%</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>CPU Usage</span>
                              <span className="font-mono">{health.performance.cpuUsage.toFixed(1)}%</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span>Last Updated</span>
                              <span className="text-sm text-muted-foreground">
                                {new Date(health.performance.lastCheck).toLocaleTimeString()}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </div>
              )}

              {/* Loading State */}
              {loading && !health && (
                <div className="px-4 lg:px-6">
                  <Card>
                    <CardContent className="flex items-center justify-center py-8">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-muted-foreground">Checking system health...</p>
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
