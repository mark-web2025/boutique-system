# Boutique System

Sistema de gestión integral para boutique (inventario, punto de venta POS, caja, compras, proveedores, clientes, gastos, kardex y reportes) desarrollado con **Node.js**, **Express**, **EJS** y **PostgreSQL**.

## Requisitos

- Node.js 18 o superior
- PostgreSQL (local, Supabase o Render PostgreSQL)

## Instalación local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea tu archivo `.env` a partir de la plantilla (nunca subas `.env` a Git):
   ```bash
   cp .env.example .env
   ```
3. Completa las variables de conexión (`DATABASE_URL` o `DB_*`), `SESSION_SECRET`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env`.
4. Inicializa la estructura de base de datos y el usuario administrador inicial:
   ```bash
   npm run init-db
   ```
5. Inicia el servidor:
   ```bash
   npm start
   ```
