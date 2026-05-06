# 🛒 ShopFlow — Plataforma E-Commerce en Microservicios

[![CI/CD Pipeline](https://github.com/TU-USUARIO/shopflow/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/TU-USUARIO/shopflow/actions)

Plataforma de comercio electrónico construida con arquitectura de microservicios, aplicando la filosofía DevOps y la metodología de los 12 factores.

## 🏗️ Arquitectura

```
Cliente (Browser/App)
        │
    ┌───▼───────────┐
    │  API Gateway  │  ← Nginx :80
    └───┬───────────┘
        │
   ┌────┼────────────────────┐
   ▼    ▼    ▼               ▼
[Users][Catalog][Cart]  [Orders]
:3001  :3002  :3003      :3004
   │              │
[PostgreSQL]   [Redis]  [MongoDB]
```

## 📦 Servicios

| Servicio | Puerto | Tecnología | Descripción |
|---|---|---|---|
| API Gateway | 80 | Nginx | Punto de entrada único |
| user-service | 3001 | Node.js | Usuarios y autenticación |
| catalog-service | 3002 | Node.js | Catálogo de productos |
| cart-service | 3003 | Node.js | Carrito de compras |
| order-service | 3004 | Node.js | Gestión de pedidos |
| PostgreSQL | 5432 | postgres:15 | BD relacional |
| MongoDB | 27017 | mongo:7 | BD documental |
| Redis | 6379 | redis:7 | Caché y sesiones |

## 🚀 Cómo levantar el proyecto

### Requisitos
- Docker Desktop instalado y corriendo
- Git

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU-USUARIO/shopflow.git
cd shopflow

# 2. Copiar variables de entorno
cp .env.example .env

# 3. Levantar todos los servicios
docker compose up --build

# 4. Verificar que todo esté corriendo
docker compose ps
```

### Verificar servicios (en otra terminal)

```bash
curl http://localhost/health                    # Gateway
curl http://localhost:3001/health               # Users
curl http://localhost:3002/health               # Catalog
curl http://localhost:3002/products             # Lista productos
curl http://localhost:3003/health               # Cart
curl http://localhost:3004/health               # Orders
```

## 🧪 Pruebas

```bash
# Dentro del contenedor de user-service
docker compose exec user-service npm test

# O localmente en cada servicio
cd user-service && npm ci && npm test
```

## 🔄 CI/CD con GitHub Actions

El pipeline se define en `.github/workflows/ci-cd.yml` y ejecuta:

1. **Test** — Pruebas unitarias con Jest en cada servicio
2. **Build** — Construcción de imágenes Docker
3. **Deploy** — Despliegue automático al hacer push a `main`

## 📋 Variables de Entorno

Ver `.env.example` para la lista completa. Las principales son:

| Variable | Descripción | Default |
|---|---|---|
| `POSTGRES_USER` | Usuario de PostgreSQL | shopflow |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL | shopflow123 |
| `JWT_SECRET` | Llave secreta para JWT | dev-secret-key |
| `NODE_ENV` | Entorno de ejecución | development |

## ☁️ Despliegue en AWS

Servicios utilizados:
- **ECS Fargate** — Runtime de contenedores
- **ECR** — Registro de imágenes Docker
- **RDS PostgreSQL** — Base de datos principal
- **ElastiCache Redis** — Caché
- **S3 + CloudFront** — Archivos estáticos e imágenes
- **CloudWatch** — Logs y monitoreo
