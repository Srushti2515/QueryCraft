
import practicePool from './src/config/practiceDb.js';

const testConnection = async () => {
  try {
    const result = await practicePool.query(`
      SELECT
        current_database() AS database_name,
        current_user AS database_user,
        current_schema() AS active_schema,
        COUNT(*) AS student_count
      FROM practice.students;
    `);

    console.log('Practice database connected successfully!');
    console.log(result.rows[0]);
  } catch (error) {
    console.error('Practice database connection failed:', error.message);
  } finally {
    await practicePool.end();
  }
};

testConnection();
