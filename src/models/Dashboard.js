// src/models/Dashboard.js
const pool = require('../config/database');

const Dashboard = {
    getKpis: async () => {
        // Obtenemos la fecha de hoy en formato YYYY-MM-DD según la zona horaria del servidor
        const queries = {
            ventasHoy: `
                SELECT COALESCE(SUM(total), 0) as total 
                FROM ventas 
                WHERE date(fecha) = CURRENT_DATE AND estado = 'completado'
            `,
            // Utilidad = Precio Venta - Costo (de los productos vendidos hoy)
            utilidadHoy: `
                SELECT COALESCE(SUM( (dv.subtotal) - (dv.cantidad * p.precio_compra) ), 0) as total
                FROM detalle_ventas dv
                JOIN ventas v ON dv.venta_id = v.id
                JOIN productos p ON dv.producto_id = p.id
                WHERE date(v.fecha) = CURRENT_DATE AND v.estado = 'completado'
            `,
            productosTotal: `SELECT COUNT(*) as total FROM productos WHERE activo = true`,
            clientesTotal: `SELECT COUNT(*) as total FROM clientes`
        };

        const [ventas, utilidad, productos, clientes] = await Promise.all([
            pool.query(queries.ventasHoy),
            pool.query(queries.utilidadHoy),
            pool.query(queries.productosTotal),
            pool.query(queries.clientesTotal)
        ]);

        return {
            ventas: parseFloat(ventas.rows[0].total),
            ganancias: parseFloat(utilidad.rows[0].total),
            productos: parseInt(productos.rows[0].total),
            clientes: parseInt(clientes.rows[0].total),
            alertas: 0
        };
    },

    // Contar productos con bajo stock
    getStockAlerts: async () => {
        const query = `SELECT COUNT(*) as total FROM productos WHERE stock_actual <= stock_minimo AND activo = true`;
        const { rows } = await pool.query(query);
        return parseInt(rows[0].total);
    },

    // Gráfico de ventas últimos 7 días (fijo y continuo de los últimos 7 días)
    getSalesLastWeek: async () => {
        const query = `
            WITH dias AS (
                SELECT (CURRENT_DATE - i)::date AS fecha
                FROM generate_series(6, 0, -1) AS i
            )
            SELECT 
                TO_CHAR(d.fecha, 'YYYY-MM-DD') AS fecha_iso, 
                COALESCE(SUM(v.total), 0)::numeric AS total 
            FROM dias d
            LEFT JOIN ventas v ON date(v.fecha) = d.fecha AND v.estado = 'completado'
            GROUP BY d.fecha 
            ORDER BY d.fecha ASC
        `;
        const { rows } = await pool.query(query);
        return rows;
    },

    // Top 5 Productos más vendidos
    getTopProducts: async () => {
        const query = `
            SELECT p.nombre, SUM(dv.cantidad) as cantidad_vendida
            FROM detalle_ventas dv
            JOIN ventas v ON dv.venta_id = v.id
            JOIN productos p ON dv.producto_id = p.id
            WHERE v.estado = 'completado'
            GROUP BY p.id, p.nombre
            ORDER BY cantidad_vendida DESC
            LIMIT 5
        `;
        const { rows } = await pool.query(query);
        return rows;
    }
};

module.exports = Dashboard;
