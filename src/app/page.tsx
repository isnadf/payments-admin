'use client';

import { AppSidebar } from "~/components/app-sidebar"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import { SiteHeader } from "~/components/site-header"
import { PaymentNotification, usePaymentStatus } from "~/components/payment-notification"
import {
  SidebarInset,
  SidebarProvider,
} from "~/components/ui/sidebar"

import data from "./dashboard/data.json"

export default function Home() {
  const paymentStatus = usePaymentStatus();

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
              
              {/* Dashboard Cards */}
              <SectionCards />
              
              {/* Chart */}
              <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div>
              
              {/* Data Table */}
              <DataTable data={data} />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
