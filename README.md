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

## Despliegue en Render + Supabase

1. Crea un proyecto en **Supabase** y copia el Connection String de **Connect → Session pooler** (puerto `5432`, IPv4).
2. En **Render**, crea un **Web Service** conectado a este repositorio (`Build Command: npm install`, `Start Command: npm start`).
3. Configura en Render las variables de entorno:
   - `NODE_ENV=production`
   - `SESSION_SECRET` *(clave aleatoria segura)*
   - `DATABASE_URL` *(URI del Session pooler de Supabase)*
   - `DB_SSL=true`
   - `ADMIN_EMAIL` y `ADMIN_PASSWORD` *(solo para inicializar el primer administrador con `npm run init-db`)*
   - `APP_LOCALE=es-PE`, `APP_TIMEZONE=America/Lima`, `APP_CURRENCY=PEN`
4. Ejecuta `npm run init-db` una vez para crear las tablas y el usuario administrador inicial.
