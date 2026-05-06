const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const PORT = process.env.PORT || 3003;

// Carrito en memoria (simula Redis)
const carts = {};

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'cart-service', version: '1.0.0' });
});

app.get('/cart/:userId', (req, res) => {
  const cart = carts[req.params.userId] || { items: [], total: 0 };
  res.json(cart);
});

app.post('/cart/:userId/add', (req, res) => {
  const { productId, name, price, quantity } = req.body;
  if (!productId || !price || !quantity)
    return res.status(400).json({ error: 'Faltan datos del producto' });

  if (!carts[req.params.userId]) carts[req.params.userId] = { items: [], total: 0 };
  const cart = carts[req.params.userId];

  const existing = cart.items.find(i => i.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ productId, name, price, quantity });
  }
  cart.total = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  res.json(cart);
});

app.delete('/cart/:userId/remove/:productId', (req, res) => {
  const cart = carts[req.params.userId];
  if (!cart) return res.status(404).json({ error: 'Carrito no encontrado' });
  cart.items = cart.items.filter(i => i.productId !== req.params.productId);
  cart.total = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  res.json(cart);
});

app.delete('/cart/:userId', (req, res) => {
  delete carts[req.params.userId];
  res.json({ message: 'Carrito vaciado' });
});

app.listen(PORT, () => console.log(`cart-service corriendo en puerto ${PORT}`));
