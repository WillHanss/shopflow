const request = require("supertest");
const express = require("express");

// coso para tests
const app = express();
app.use(express.json());
app.get("/health", (req, res) =>
  res.json({ status: "ok", service: "user-service" }),
);
app.post("/users/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: "Faltan campos requeridos" });
  res.status(201).json({ id: 1, name, email });
});
app.post("/users/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Faltan credenciales" });
  res.json({ token: "jwt-test", email });
});

describe("user-service", () => {
  test("GET /health responde ok", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("POST /users/register crea usuario correctamente", async () => {
    const res = await request(app)
      .post("/users/register")
      .send({ name: "Ana", email: "ana@test.mx", password: "1234" });
    expect(res.statusCode).toBe(201);
    expect(res.body.email).toBe("ana@test.mx");
  });

  test("POST /users/register falla sin campos", async () => {
    const res = await request(app).post("/users/register").send({});
    expect(res.statusCode).toBe(400);
  });

  test("POST /users/login devuelve token", async () => {
    const res = await request(app)
      .post("/users/login")
      .send({ email: "ana@test.mx", password: "1234" });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});
