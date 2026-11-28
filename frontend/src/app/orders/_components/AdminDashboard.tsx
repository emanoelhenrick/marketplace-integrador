import { Wallet, Package, Hammer } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { OrderStatus } from "@/types/order";
import type { AdminMetrics } from "@/types/admin";
import { formatBRL } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { KpiCard } from "./KpiCard";
import { BarList } from "./BarList";

interface AdminDashboardProps {
  data: { metrics: AdminMetrics };
}

export function AdminDashboard({ data }: AdminDashboardProps) {
  const { metrics } = data;
  const statusCounts = metrics.ordersByStatus;
  const topProducts = metrics.topProducts;

  const statusData = (Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map(
    (status) => ({
      label: ORDER_STATUS_LABEL[status],
      value: statusCounts[status] ?? 0,
      displayValue: String(statusCounts[status] ?? 0),
    }),
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <KpiCard
          icon={<Wallet className="w-5 h-5" />}
          label="Vendas simuladas"
          value={formatBRL(metrics.revenue)}
          hint="Excluindo pedidos cancelados"
        />
        <KpiCard
          icon={<Package className="w-5 h-5" />}
          label="Pedidos"
          value={String(metrics.ordersTotal)}
        />
        <KpiCard
          icon={<Hammer className="w-5 h-5" />}
          label="Artesãos ativos"
          value={String(metrics.activeArtisans)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
        <Card>
          <CardHeader>
            <CardTitle>Pedidos por status</CardTitle>
          </CardHeader>
          <CardContent>
            <BarList data={statusData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Produtos mais vendidos</CardTitle>
            <CardDescription>Por unidades vendidas</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList
              data={topProducts.map((p) => ({
                label: p.name,
                value: p.revenue > 0 ? p.revenue : p.qty,
                displayValue:
                  p.revenue > 0
                    ? formatBRL(p.revenue)
                    : `${p.qty} ${p.qty === 1 ? "un." : "uns."}`,
              }))}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}