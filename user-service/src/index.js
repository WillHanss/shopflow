const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());

const PORT = process.env.PORT || 3001;

// check
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "user-service", version: "1.0.0" });
});

// endpoints simulados
app.post("/users/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: "Faltan campos requeridos" });
  res
    .status(201)
    .json({ id: Date.now(), name, email, message: "Usuario registrado" });
});

app.post("/users/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Faltan credenciales" });
  res.json({
    token: "jwt-simulado-" + Buffer.from(email).toString("base64"),
    email,
  });
});

app.get("/users/:id", (req, res) => {
  res.json({ id: req.params.id, name: "demo", email: "demo@demo.com" });
});

app.listen(PORT, () => console.log(`user-service corriendo en puerto ${PORT}`));
