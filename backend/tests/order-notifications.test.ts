import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildOrderCreatedNotifications,
  buildOrderStatusChangedNotification,
} from "../src/jobs/order-notifications";

const order = {
  id: "123456",
  userId: "cliente-1",
  customerName: "Camila",
  totalAmount: 400,
  items: [
    { artisanId: "ze", quantity: 2, unitPrice: 100, product: { name: "Boneco de barro" } },
    { artisanId: "rita", quantity: 1, unitPrice: 150, product: { name: "Renda" } },
    { artisanId: "ze", quantity: 1, unitPrice: 50, product: { name: "Vaso" } },
    { artisanId: null, quantity: 1, unitPrice: 0, product: { name: "Sem artesão" } },
  ],
};

describe("buildOrderCreatedNotifications", () => {
  const notifications = buildOrderCreatedNotifications(order);

  it("notifica o comprador e cada artesão uma única vez", () => {
    assert.deepEqual(
      notifications.map((n) => n.userId),
      ["cliente-1", "ze", "rita"]
    );
    assert.ok(notifications.every((n) => n.orderId === "123456"));
  });

  it("mostra a cada artesão só as peças e o subtotal dele", () => {
    const ze = notifications.find((n) => n.userId === "ze")!;
    assert.match(ze.message, /3 peça\(s\)/);
    assert.match(ze.message, /2x Boneco de barro, 1x Vaso/);
    assert.match(ze.message, /R\$\s?250,00/);
    assert.doesNotMatch(ze.message, /Renda/);
  });
});

describe("buildOrderStatusChangedNotification", () => {
  it("traduz o status para o comprador", () => {
    const n = buildOrderStatusChangedNotification(order, "shipped");
    assert.equal(n.userId, "cliente-1");
    assert.equal(n.title, "Pedido #123456 enviado");
  });
});
