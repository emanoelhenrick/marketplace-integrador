"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PackageCheck,
  Package,
  Receipt,
  Truck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { RoleGuard } from "@/components/auth/role-guard";
import { StatusBadge } from "@/components/cards/StatusBadge";
import { PageLoading, PageMessage } from "@/components/common/page-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOrderMutations } from "@/hooks/use-order-mutations";
import { useSession } from "@/hooks/use-session";
import { formatBRL, formatDate, formatOrderId } from "@/lib/format";
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABEL,
  allowedTransitions,
} from "@/lib/order-status";
import { ACCESS, allowRoles } from "@/lib/permissions";
import type { Order, OrderStatus } from "@/types/order";
import { useOrderDetail } from "@/hooks/use-orders";

const STEP_INFO: Record<
  Exclude<OrderStatus, "cancelled">,
  { description: string; icon: typeof Clock }
> = {
  pending: { description: "Aguardando confirmação do pagamento.", icon: Clock },
  paid: { description: "Pagamento simulado aprovado. O artesão vai preparar o envio.", icon: CheckCircle2 },
  shipped: { description: "Pedido em trânsito para entrega.", icon: Truck },
  delivered: { description: "Pedido entregue com sucesso.", icon: PackageCheck },
  processing: { description: "O artesão está preparando as suas peças.", icon: Package },
};

function OrderDetail({
  order,
  productById,
  onUpdated,
}: {
  order: Order;
  productById: ReturnType<typeof useOrderDetail>["productById"];
  onUpdated: (order: Order) => void;
}) {
  const { user } = useSession();
  const role = user?.role ?? null;
  const { busy, changeStatus } = useOrderMutations(order, onUpdated);

  const isCancelled = order.status === "cancelled";
  const currentStep = ORDER_STATUS_FLOW.indexOf(order.status);
  const items = order.items ?? [];
  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  const transitions = allowedTransitions(role, order.status);

  return (
    <main className="px-4 sm:px-8 lg:px-20 py-2 sm:py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline mb-2"
          >
            <ArrowLeft className="size-3.5" />
            Voltar para pedidos
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold">Pedido {formatOrderId(order.id)}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Realizado em {formatDate(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <Card className="bg-brand-soft/40">
        <CardHeader>
          <CardTitle className="text-lg">Acompanhamento do pedido</CardTitle>
        </CardHeader>
        <CardContent>
          {isCancelled ? (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 text-destructive">
              <XCircle className="size-6 shrink-0" />
              <div>
                <p className="font-semibold">Pedido cancelado</p>
                <p className="text-sm opacity-90">
                  Este pedido foi cancelado e não seguirá para entrega.
                </p>
              </div>
            </div>
          ) : (
            <ol className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {ORDER_STATUS_FLOW.map((status, index) => {
                const { icon: Icon, description } =
                  STEP_INFO[status as keyof typeof STEP_INFO];
                const done = index <= currentStep;
                const active = index === currentStep;
                return (
                  <li
                    key={status}
                    className={`flex md:flex-col items-start gap-3 p-3.5 rounded-xl border transition-colors ${
                      active
                        ? "bg-card border-brand shadow-sm"
                        : done
                          ? "bg-card/70 border-brand/30"
                          : "bg-muted/40 border-transparent opacity-60"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-full shrink-0 ${
                        done ? "bg-brand text-white" : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold leading-tight">
                        {ORDER_STATUS_LABEL[status]}
                      </p>
                      <p className="text-xs text-muted-foreground leading-snug">
                        {description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">
              Peças do pedido{items.length > 0 ? ` (${items.length})` : ""}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                Este pedido não retornou peças.
              </p>
            ) : (
              items.map((item) => {
                const product = productById.get(String(item.productId));
                const name = product?.name ?? "Peça artesanal";
                const price = item.unitPrice ?? product?.price ?? 0;
                return (
                  <div
                    key={String(item.productId)}
                    className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {product?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.image}
                          alt={name}
                          className="size-16 rounded-lg object-cover bg-muted shrink-0"
                        />
                      ) : (
                        <div className="size-16 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <Package className="size-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Quantidade: {item.quantity} × {formatBRL(price)}
                        </p>
                      </div>
                    </div>
                    <p className="font-bold shrink-0">
                      {formatBRL(price * item.quantity)}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="size-4 text-brand" />
                Resumo do pedido
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Número</span>
                <span className="font-mono font-medium text-foreground">{formatOrderId(order.id)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Situação</span>
                <span className="font-medium text-foreground">
                  {ORDER_STATUS_LABEL[order.status]}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-muted-foreground">
                <span>Realizado em</span>
                <span className="font-medium text-foreground text-right">
                  {formatDate(order.createdAt)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Peças</span>
                <span className="font-medium text-foreground">
                  {items.length > 0 ? totalUnits : "—"}
                </span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between text-base font-bold">
                <span>Valor total</span>
                <span>{formatBRL(order.totalAmount)}</span>
              </div>
            </CardContent>
          </Card>

          {transitions.length > 0 && (
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="text-lg">Ações</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {transitions.map((status) => (
                  <Button
                      key={status}
                      disabled={busy}
                      onClick={() => changeStatus(status)}
                      className="cursor-pointer"
                    >
                      Marcar como {ORDER_STATUS_LABEL[status].toLowerCase()}
                    </Button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
}

function OrderTrackingContent() {
  const params = useParams<{ id: string }>();
  const { access, order, setOrder, productById } = useOrderDetail(params.id);

  if (access === "loading") return <PageLoading label="Carregando detalhes do pedido..." />;

  if (access === "forbidden") {
    return (
      <main className="px-4 sm:px-8 lg:px-20 py-4 space-y-4">
        <PageMessage
          title="Acesso negado"
          description="Você não tem permissão para ver este pedido."
        />
        <div className="flex justify-center">
          <Button render={<Link href="/orders" />}>Voltar para pedidos</Button>
        </div>
      </main>
    );
  }

  if (access === "not_found" || !order) {
    return (
      <main className="px-4 sm:px-8 lg:px-20 py-4 space-y-4">
        <PageMessage
          title="Pedido não encontrado"
          description="Não foi possível carregar as informações deste pedido."
        />
        <div className="flex justify-center">
          <Button render={<Link href="/orders" />}>Voltar para pedidos</Button>
        </div>
      </main>
    );
  }

  return <OrderDetail order={order} productById={productById} onUpdated={setOrder} />;
}

export default function OrderTrackingPage() {
  return (
    <RoleGuard
      allow={allowRoles(ACCESS.anyUser)}
      loginTitle="Você precisa entrar para acompanhar este pedido"
      loginDescription="Entre com sua conta para visualizar o status e os detalhes do pedido."
    >
      <OrderTrackingContent />
    </RoleGuard>
  );
}