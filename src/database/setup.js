// src/database/setup.js
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const pool = require('../config/database');

const setupDatabase = async () => {
    try {
        const schemaPath = path.join(__dirname, 'schema.sql');
        if (!fs.existsSync(schemaPath)) {
            throw new Error(`No se encontró el archivo ${schemaPath}`);
        }

        const sql = fs.readFileSync(schemaPath, 'utf8');
        console.log('🔄 Creando tablas desde schema.sql...');
        await pool.query(sql);
        console.log('✅ Esquema de base de datos verificado/creado correctamente.');

        // Insertar configuración por defecto si la tabla está vacía
        const configRes = await pool.query('SELECT COUNT(*)::int AS count FROM public.configuracion');
        if (configRes.rows[0].count === 0) {
            await pool.query(
                `INSERT INTO public.configuracion (nombre_negocio, moneda, zona_horaria)
                 VALUES ($1, $2, $3)`,
                ['Mi Boutique', 'S/', process.env.APP_TIMEZONE || 'America/Lima']
            );
            console.log('✅ Configuración inicial del negocio creada.');
        }

        // Crear usuario administrador inicial si no existe ninguno y se definieron variables de entorno
        const usersRes = await pool.query('SELECT COUNT(*)::int AS count FROM public.usuarios');
        if (usersRes.rows[0].count === 0) {
            const adminEmail = process.env.ADMIN_EMAIL;
            const adminPassword = process.env.ADMIN_PASSWORD;
            const adminName = process.env.ADMIN_NAME || 'Administrador';

            if (adminEmail && adminPassword) {
                const salt = await bcrypt.genSalt(10);
                const hashed = await bcrypt.hash(adminPassword, salt);
                await pool.query(
                    `INSERT INTO public.usuarios (nombre, email, password, rol, activo)
                     VALUES ($1, $2, $3, 'admin', true)`,
                    [adminName, adminEmail, hashed]
                );
                console.log(`✅ Usuario administrador inicial creado (${adminEmail}).`);
            } else {
                console.log('ℹ️ No hay usuarios en la BD. Define ADMIN_EMAIL y ADMIN_PASSWORD en tus variables de entorno y vuelve a ejecutar `npm run init-db`.');
            }
        }

        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error configurando la base de datos:', error);
        await pool.end().catch(() => {});
        process.exit(1);
    }
};

setupDatabase();
