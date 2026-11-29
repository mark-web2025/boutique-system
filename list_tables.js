const pool = require('./src/config/database');

(async () => {
    try {
        const { rows } = await pool.query(
            "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
        );
        console.log('Tables in database:', rows.map((r) => r.table_name).join(', '));
    } catch (err) {
        console.error(err.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();
