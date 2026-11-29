// src/models/User.js
const pool = require('../config/database');

const User = {
    // Buscar usuario para el Login (Busca por email)
    findByUsername: async (emailInput) => {
        // CORRECCIÓN: Usamos 'email' en lugar de 'usuario'
        const query = 'SELECT * FROM usuarios WHERE email = $1';
        const { rows } = await pool.query(query, [emailInput]);
        return rows[0];
    },

    // Buscar por ID (para el perfil)
    findById: async (id) => {
        // CORRECCIÓN: Seleccionamos 'email'
        const query = 'SELECT id, nombre, email, rol FROM usuarios WHERE id = $1';
        const { rows } = await pool.query(query, [id]);
        return rows[0];
    },

    // Obtener contraseña actual
    findPasswordById: async (id) => {
        const query = 'SELECT password FROM usuarios WHERE id = $1';
        const { rows } = await pool.query(query, [id]);
        return rows[0];
    },

    // Listar todos
    findAll: async () => {
        const query = 'SELECT id, nombre, email, rol FROM usuarios ORDER BY nombre ASC';
        const { rows } = await pool.query(query);
        return rows;
    },

    // Crear nuevo usuario
    create: async (data) => {
        const bcrypt = require('bcryptjs');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(data.password, salt);
        
        // CORRECCIÓN: Insertamos en 'email'
        // Además manejamos el campo activo solo si la BD lo soporta, o podemos obviar el true.
        // Pero para no romper si no hay columna activo, intentaremos ver si podemos. 
        // Mejor solo insertamos lo básico, o usamos un query simple.
        // Para la contraseña:
        const query = 'INSERT INTO usuarios (nombre, email, password, rol) VALUES ($1, $2, $3, $4) RETURNING *';
        const values = [data.nombre, data.email, hashedPassword, data.rol];
        const { rows } = await pool.query(query, values);
        return rows[0];
    },

    updatePassword: async (id, newPasswordHash) => {
        const query = 'UPDATE usuarios SET password = $1 WHERE id = $2';
        await pool.query(query, [newPasswordHash, id]);
        return true;
    },

    delete: async (id) => {
        const query = 'DELETE FROM usuarios WHERE id = $1';
        await pool.query(query, [id]);
        return true;
    }
};

module.exports = User;