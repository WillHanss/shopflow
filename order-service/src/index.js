const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const PORT = process.env.PORT || 3004;
const CATALOG_URL = process.env.CATALOG_URL || "http://catalog-service:3002";

// Pedidos en memoria
const orders = [];

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "order-service", version: "1.0.0" });
});

app.post("/orders", async (req, res) => {
  const { userId, items, total } = req.body;
  if (!userId || !items || !total)
    return res.status(400).json({ error: "Faltan datos del pedido" });

  // descontar items del stock en catalog-service por pedido
  const stockErrors = [];
  for (const item of items) {
    try {
      const response = await fetch(
        `${CATALOG_URL}/products/${item.productId}/stock`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: item.qty }),
        },
      );
      if (!response.ok) {
        const err = await response.json();
        stockErrors.push(`Producto ${item.productId}: ${err.error}`);
      }
    } catch (e) {
      console.warn(
        `No se pudo actualizar stock para producto ${item.productId}:`,
        e.message,
      );
    }
  }

  const order = {
    id: `ORD-${Date.now()}`,
    userId,
    items,
    total,
    status: "pending",
    stockWarnings: stockErrors.length > 0 ? stockErrors : undefined,
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  res.status(201).json(order);
});

app.get("/orders", (req, res) => {
  res.json({ total: orders.length, orders });
});

app.get("/orders/:id", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Pedido no encontrado" });
  res.json(order);
});

app.get("/orders/user/:userId", (req, res) => {
  const userOrders = orders.filter((o) => o.userId === req.params.userId);
  res.json({ total: userOrders.length, orders: userOrders });
});

app.patch("/orders/:id/status", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Pedido no encontrado" });
  const validStatuses = [
    "pending",
    "paid",
    "shipped",
    "delivered",
    "cancelled",
  ];
  if (!validStatuses.includes(req.body.status))
    return res.status(400).json({ error: "Estado inválido" });
  order.status = req.body.status;
  order.updatedAt = new Date().toISOString();
  res.json(order);
});

app.listen(PORT, () =>
  console.log(`order-service corriendo en puerto ${PORT}`),
);
