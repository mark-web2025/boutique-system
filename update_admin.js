const bcrypt = require('bcryptjs');
const pool = require('./src/config/database');

(async () => {
    const email = process.env.ADMIN_EMAIL || 'admin@boutique.com';
    const newPassword = process.argv[2] || process.env.ADMIN_PASSWORD;

    if (!newPassword) {
        console.error('Uso: node update_admin.js <nueva_password> (o define ADMIN_PASSWORD en .env)');
        await pool.end();
        process.exit(1);
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(newPassword, salt);
        const result = await pool.query(
            'UPDATE usuarios SET password = $1 WHERE email = $2 RETURNING id',
            [hashed, email]
        );
        if (result.rowCount === 0) {
            console.error(`No se encontró ningún usuario con el correo ${email}`);
            process.exitCode = 1;
        } else {
            console.log(`Contraseña actualizada correctamente para ${email}`);
        }
    } catch (err) {
        console.error(err.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
