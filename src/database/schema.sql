-- src/database/schema.sql
-- Esquema limpio de Boutique System (sin datos sensibles ni contraseñas)

CREATE TABLE IF NOT EXISTS public.usuarios (
    id SERIAL PRIMARY KEY,
    nombre character varying(100) NOT NULL,
    email character varying(100) NOT NULL UNIQUE,
    password character varying(255) NOT NULL,
    rol character varying(20) DEFAULT 'vendedor',
    creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.configuracion (
    id SERIAL PRIMARY KEY,
    nombre_negocio character varying(100) DEFAULT 'Mi Boutique',
    ruc character varying(20) DEFAULT '20000000001',
    direccion character varying(200) DEFAULT 'Dirección del Negocio',
    telefono character varying(50) DEFAULT '999-999-999',
    email character varying(100) DEFAULT 'contacto@negocio.com',
    moneda character varying(5) DEFAULT 'S/',
    logo_url character varying(255) DEFAULT NULL,
    mensaje_ticket text DEFAULT '¡Gracias por su compra!',
    zona_horaria character varying(50) DEFAULT 'America/Lima'
);

CREATE TABLE IF NOT EXISTS public.categorias (
    id SERIAL PRIMARY KEY,
    nombre character varying(50) NOT NULL,
    descripcion text,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.clientes (
    id SERIAL PRIMARY KEY,
    nombre character varying(100) NOT NULL,
    documento character varying(20) UNIQUE,
    telefono character varying(20),
    email character varying(100),
    direccion text,
    creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.proveedores (
    id SERIAL PRIMARY KEY,
    ruc character varying(20),
    nombre_empresa character varying(100) NOT NULL,
    nombre_contacto character varying(100),
    telefono character varying(20),
    email character varying(100),
    direccion character varying(255),
    activo boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.productos (
    id SERIAL PRIMARY KEY,
    codigo_barras character varying(50) UNIQUE,
    nombre character varying(100) NOT NULL,
    descripcion text,
    categoria_id integer REFERENCES public.categorias(id),
    precio_compra numeric(10,2) NOT NULL,
    precio_venta numeric(10,2) NOT NULL,
    stock_actual integer DEFAULT 0,
    stock_minimo integer DEFAULT 5,
    talla character varying(10),
    imagen_url character varying(255),
    creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    activo boolean DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.caja_sesiones (
    id SERIAL PRIMARY KEY,
    usuario_id integer NOT NULL,
    fecha_apertura timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    fecha_cierre timestamp without time zone,
    monto_inicial numeric(10,2) DEFAULT 0,
    monto_final numeric(10,2) DEFAULT 0,
    monto_sistema numeric(10,2) DEFAULT 0,
    estado character varying(20) DEFAULT 'abierta'
);

CREATE TABLE IF NOT EXISTS public.compras (
    id SERIAL PRIMARY KEY,
    proveedor_id integer REFERENCES public.proveedores(id),
    usuario_id integer,
    tipo_comprobante character varying(20) DEFAULT 'Factura',
    numero_comprobante character varying(50),
    fecha timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    total numeric(10,2) DEFAULT 0.00,
    observaciones text,
    estado character varying(20) DEFAULT 'completado'
);

CREATE TABLE IF NOT EXISTS public.detalle_compras (
    id SERIAL PRIMARY KEY,
    compra_id integer REFERENCES public.compras(id) ON DELETE CASCADE,
    producto_id integer REFERENCES public.productos(id),
    cantidad integer NOT NULL,
    costo_unitario numeric(10,2) NOT NULL,
    subtotal numeric(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ventas (
    id SERIAL PRIMARY KEY,
    usuario_id integer REFERENCES public.usuarios(id),
    cliente_id integer REFERENCES public.clientes(id),
    fecha timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    tipo_comprobante character varying(20) DEFAULT 'boleta',
    total numeric(10,2) NOT NULL,
    estado character varying(20) DEFAULT 'completado',
    metodo_pago character varying(50) DEFAULT 'Efectivo'
);

CREATE TABLE IF NOT EXISTS public.detalle_ventas (
    id SERIAL PRIMARY KEY,
    venta_id integer REFERENCES public.ventas(id) ON DELETE CASCADE,
    producto_id integer REFERENCES public.productos(id),
    cantidad integer NOT NULL,
    precio_unitario numeric(10,2) NOT NULL,
    subtotal numeric(10,2) NOT NULL,
    descuento numeric(10,2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS public.gastos (
    id SERIAL PRIMARY KEY,
    descripcion character varying(255) NOT NULL,
    monto numeric(10,2) NOT NULL,
    usuario_id integer,
    fecha timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);
