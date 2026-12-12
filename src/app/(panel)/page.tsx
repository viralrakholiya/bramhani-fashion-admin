import type { Metadata } from "next";
import Link from "next/link";
import {
  Mail,
  Package,
  ShoppingBag,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { AccessDenied } from "@/components/common/AccessDenied";
import { LowStockList } from "@/components/dashboard/LowStockList";
import { OrdersByStatusChart } from "@/components/dashboard/OrdersByStatusChart";
import { RecentOrders } from "@/components/dashboard/RecentOrders";
import { SalesChart } from "@/components/dashboard/SalesChart";
import { StatCard } from "@/components/dashboard/StatCard";
import { TopProductsList } from "@/components/dashboard/TopProductsList";
import { requireModulePage } from "@/lib/permissions";
import { formatCurrency } from "@/lib/utils";
import {
  getDashboardOverview,
  type DashboardRangeDays,
} from "@/services/dashboard";
import { getStoreBranding } from "@/services/site-meta";

export const metadata: Metadata = {
  title: "Dashboard",
};

function parseRange(raw?: string): DashboardRangeDays {
  if (raw === "7") return 7;
  if (raw === "90") return 90;
  return 30;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const access = await requireModulePage("dashboard");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Dashboard" />;
  }

  const sp = await searchParams;
  const rangeDays = parseRange(sp.range);

  const [overview, branding] = await Promise.all([
    getDashboardOverview(rangeDays),
    getStoreBranding(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-admin-fg">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Store performance and live catalog metrics for {branding.name}.
          </p>
        </div>
      </div>

      {/* Primary KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={`${overview.rangeDays}-Day Revenue`}
          value={formatCurrency(overview.revenueInRange, branding.currency)}
          subtext={`Avg order value ${formatCurrency(overview.averageOrderValue, branding.currency)}`}
          icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label={`Orders (${overview.rangeDays}d)`}
          value={String(overview.ordersInRange)}
          subtext={`${overview.ordersToday} placed today`}
          icon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Customers"
          value={String(overview.customersTotal)}
          subtext={`${overview.newCustomers30d} new in last 30 days`}
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Active Products"
          value={String(overview.activeProductsCount)}
          subtext={`${overview.lowStockVariants.length} low-stock variant alerts`}
          icon={<Package className="h-4 w-4" aria-hidden="true" />}
        />
        <Link href="/reviews?status=pending" className="block">
          <StatCard
            label="Pending Reviews"
            value={String(overview.pendingReviewsCount)}
            subtext="Awaiting moderation"
            icon={<Star className="h-4 w-4" aria-hidden="true" />}
            className="hover:border-admin-border-strong"
          />
        </Link>
        <Link href="/subscribers" className="block">
          <StatCard
            label="Subscribers"
            value={String(overview.subscribersTotal)}
            subtext={`${overview.newSubscribers30d} new in last 30 days`}
            icon={<Mail className="h-4 w-4" aria-hidden="true" />}
            className="hover:border-admin-border-strong"
          />
        </Link>
      </div>

      {/* Charts row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesChart
            data={overview.chartData}
            rangeDays={overview.rangeDays}
            currency={branding.currency}
          />
        </div>
        <div>
          <OrdersByStatusChart data={overview.ordersByStatus} />
        </div>
      </div>

      {/* Top products & Low stock */}
      <div className="grid gap-6 lg:grid-cols-2">
        <TopProductsList
          products={overview.topProducts}
          currency={branding.currency}
        />
        <LowStockList variants={overview.lowStockVariants} />
      </div>

      {/* Recent orders */}
      <RecentOrders
        orders={overview.recentOrders}
        currency={branding.currency}
      />
    </div>
  );
}
