const pool = require('./src/config/database');

(async () => {
    try {
        const res = await pool.query(
            "SELECT column_name FROM information_schema.columns WHERE table_name = 'usuarios'"
        );
        console.log(res.rows);
    } catch (err) {
        console.error(err.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
})();