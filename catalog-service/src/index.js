const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const PORT = process.env.PORT || 3002;

// catálogo en memoria
const products = [
  {
    id: 1,
    name: "Camiseta Básica",
    price: 299,
    stock: 50,
    category: "Ropa",
    image: "camiseta.jpg",
  },
  {
    id: 2,
    name: "Jeans Slim",
    price: 699,
    stock: 30,
    category: "Ropa",
    image: "jeans.jpg",
  },
  {
    id: 3,
    name: "Tenis Casual",
    price: 999,
    stock: 20,
    category: "Calzado",
    image: "tenis.jpg",
  },
];

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "catalog-service", version: "1.0.0" });
});

app.get("/products", (req, res) => {
  const { category, search } = req.query;
  let result = products;
  if (category) result = result.filter((p) => p.category === category);
  if (search)
    result = result.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase()),
    );
  res.json({ total: result.length, products: result });
});

app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === parseInt(req.params.id));
  if (!product)
    return res.status(404).json({ error: "Producto no encontrado" });
  res.json(product);
});

app.post("/products", (req, res) => {
  const { name, price, stock, category } = req.body;
  if (!name || !price)
    return res.status(400).json({ error: "Nombre y precio requeridos" });
  const newProduct = {
    id: products.length + 1,
    name,
    price,
    stock: stock || 0,
    category: category || "General",
  };
  products.push(newProduct);
  res.status(201).json(newProduct);
});

// endpoint para descontar stock (order-service)
app.patch("/products/:id/stock", (req, res) => {
  const product = products.find((p) => p.id === parseInt(req.params.id));
  if (!product)
    return res.status(404).json({ error: "Producto no encontrado" });

  const { quantity } = req.body;
  if (!quantity || quantity < 1)
    return res.status(400).json({ error: "Cantidad inválida" });
  if (product.stock < quantity)
    return res
      .status(409)
      .json({ error: `Stock insuficiente. Disponible: ${product.stock}` });

  product.stock -= quantity;
  res.json({
    id: product.id,
    name: product.name,
    stockAnterior: product.stock + quantity,
    stockActual: product.stock,
  });
});

app.listen(PORT, () =>
  console.log(`catalog-service corriendo en puerto ${PORT}`),
);
