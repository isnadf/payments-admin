'use client';

import { AppSidebar } from "~/components/app-sidebar"
import { SiteHeader } from "~/components/site-header"
import {
  SidebarInset,
  SidebarProvider,
} from "~/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card"
import { Badge } from "~/components/ui/badge"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { 
  HelpCircle, 
  MessageSquare, 
  Mail,
  CreditCard,
  BarChart3,
  Shield,
  Activity,
  Download
} from 'lucide-react'

export default function HelpPage() {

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
              
              {/* Page Header */}
              <div className="px-4 lg:px-6">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Help Center</h1>
                  <p className="text-muted-foreground">
                    Simple guide to using your payment dashboard
                  </p>
                </div>
              </div>

              {/* Getting Started */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <HelpCircle className="h-5 w-5 mr-2" />
                      Getting Started
                    </CardTitle>
                    <CardDescription>
                      Welcome to your payment management system
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Alert>
                        <HelpCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Welcome!</strong> This dashboard helps you manage and track all your payment transactions. 
                          All the data you see is live and updated in real-time.
                        </AlertDescription>
                      </Alert>
                      
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <h4 className="font-semibold mb-2">What You Can Do</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            <li>• <strong>Dashboard:</strong> See all your payments at a glance</li>
                            <li>• <strong>Payment Management:</strong> View and filter payments by status</li>
                            <li>• <strong>Analytics:</strong> Understand payment patterns and trends</li>
                            <li>• <strong>Reports:</strong> Download payment data for your records</li>
                            <li>• <strong>Monitor:</strong> Check if everything is working properly</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Key Features</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            <li>• View all payment transactions in real-time</li>
                            <li>• Filter payments by status (successful, failed, pending)</li>
                            <li>• Download payment reports as Excel files</li>
                            <li>• See payment trends and analytics</li>
                            <li>• Monitor system health and performance</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* How to Use */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle>How to Use Your Dashboard</CardTitle>
                    <CardDescription>
                      Step-by-step guide to get the most out of your payment system
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="border rounded-lg p-4 h-full flex flex-col">
                        <div className="flex items-center space-x-2 mb-2">
                          <CreditCard className="h-5 w-5 text-blue-500" />
                          <h4 className="font-semibold">View All Payments</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 flex-grow">
                          Go to "Payment Management" to see all your transactions. You can filter by status (successful, failed, pending) to find what you're looking for.
                        </p>
                        <a href="/payment-dashboard" className="text-sm text-primary hover:underline">
                          Go to Payment Management →
                        </a>
                      </div>
                      
                      <div className="border rounded-lg p-4 h-full flex flex-col">
                        <div className="flex items-center space-x-2 mb-2">
                          <BarChart3 className="h-5 w-5 text-green-500" />
                          <h4 className="font-semibold">Check Analytics</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 flex-grow">
                          Visit "Analytics" to see payment trends, peak hours, and compare different time periods to understand your business better.
                        </p>
                        <a href="/analytics" className="text-sm text-primary hover:underline">
                          View Analytics →
                        </a>
                      </div>
                      
                      <div className="border rounded-lg p-4 h-full flex flex-col">
                        <div className="flex items-center space-x-2 mb-2">
                          <Download className="h-5 w-5 text-purple-500" />
                          <h4 className="font-semibold">Download Reports</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 flex-grow">
                          Use "Reports" to download your payment data as CSV files for accounting or further analysis.
                        </p>
                        <a href="/reports" className="text-sm text-primary hover:underline">
                          Download Reports →
                        </a>
                      </div>
                      
                      <div className="border rounded-lg p-4 h-full flex flex-col">
                        <div className="flex items-center space-x-2 mb-2">
                          <Activity className="h-5 w-5 text-orange-500" />
                          <h4 className="font-semibold">Monitor System</h4>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 flex-grow">
                          Check "System Monitor" to make sure everything is working properly and see system health status.
                        </p>
                        <a href="/monitor" className="text-sm text-primary hover:underline">
                          Check System Status →
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* FAQ */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Frequently Asked Questions</CardTitle>
                    <CardDescription>
                      Common questions about using your payment dashboard
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="space-y-4">
                        <div className="border-l-4 border-blue-500 pl-4">
                          <h4 className="font-semibold mb-2">What does "successful payment" mean?</h4>
                          <p className="text-sm text-muted-foreground">
                            A successful payment is one that completed without any issues. The money was successfully transferred and the transaction is confirmed.
                          </p>
                        </div>
                        
                        <div className="border-l-4 border-green-500 pl-4">
                          <h4 className="font-semibold mb-2">Why do I see 0.0% success rate?</h4>
                          <p className="text-sm text-muted-foreground">
                            This means all your payments are currently in "cancelled", "failed", or "pending" status. No payments have completed successfully yet.
                          </p>
                        </div>
                        
                        <div className="border-l-4 border-purple-500 pl-4">
                          <h4 className="font-semibold mb-2">How do I download my payment data?</h4>
                          <p className="text-sm text-muted-foreground">
                            Go to the "Reports" page and click the "Export CSV" button. This will download all your payment data as a spreadsheet file.
                          </p>
                        </div>
                        
                        <div className="border-l-4 border-orange-500 pl-4">
                          <h4 className="font-semibold mb-2">What should I do if the system shows errors?</h4>
                          <p className="text-sm text-muted-foreground">
                            Check the "System Monitor" page to see if there are any issues. If problems persist, contact support at ahmedsalah998.as@gmail.com.
                          </p>
                        </div>
                        
                        <div className="border-l-4 border-red-500 pl-4">
                          <h4 className="font-semibold mb-2">How often is the data updated?</h4>
                          <p className="text-sm text-muted-foreground">
                            All data is updated in real-time. When you refresh the page or click the "Refresh" button, you'll see the latest information.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Contact Information */}
              <div className="px-4 lg:px-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MessageSquare className="h-5 w-5 mr-2" />
                      Need Help?
                    </CardTitle>
                    <CardDescription>
                      We're here to help you with your payment dashboard
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="border rounded-lg p-4">
                          <div className="flex items-center space-x-3 mb-3">
                            <Mail className="h-6 w-6 text-blue-500" />
                            <div>
                              <div className="font-medium">Email Support</div>
                              <div className="text-sm text-muted-foreground">Get help via email</div>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            Send us an email and we'll get back to you within 24 hours.
                          </p>
                          <a href="mailto:ahmedsalah998.as@gmail.com" className="text-sm text-primary hover:underline">
                            ahmedsalah998.as@gmail.com
                          </a>
                        </div>
                        
                        <div className="border rounded-lg p-4">
                          <div className="flex items-center space-x-3 mb-3">
                            <Shield className="h-6 w-6 text-green-500" />
                            <div>
                              <div className="font-medium">System Status</div>
                              <div className="text-sm text-muted-foreground">Check if everything is working</div>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            Monitor your system health and see if there are any issues.
                          </p>
                          <a href="/monitor" className="text-sm text-primary hover:underline">
                            Check System Status →
                          </a>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
