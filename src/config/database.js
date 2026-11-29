// src/config/database.js
const { Pool } = require('pg');
require('dotenv').config();

const useSsl = process.env.DB_SSL === 'true' || (Boolean(process.env.DATABASE_URL) && process.env.DB_SSL !== 'false');

const poolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: useSsl ? { rejectUnauthorized: false } : false
    }
    : {
        user: process.env.DB_USER,
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT) || 5432,
        ssl: useSsl ? { rejectUnauthorized: false } : false
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
    console.error('Error inesperado en el pool de PostgreSQL:', err.message);
});

// Probamos la conexión al iniciar
pool.connect((err, client, release) => {
    if (err) {
        return console.error('Error adquiriendo cliente PostgreSQL:', err.message);
    }
    console.log('Base de Datos PostgreSQL: CONECTADA');
    release();
});

module.exports = pool;