
import practicePool from '../config/practiceDb.js';

// Allow only read-only SQL queries.
const validateSQLQuery = (query) => {
  if (!query || typeof query !== 'string' || !query.trim()) {
    throw new Error('Please enter a SQL query.');
  }

  const trimmedQuery = query.trim();

  // Remove one optional trailing semicolon.
  const queryWithoutTrailingSemicolon = trimmedQuery.replace(/;\s*$/, '');

  // Reject multiple SQL statements.
  if (queryWithoutTrailingSemicolon.includes(';')) {
    throw new Error('Only one SQL statement is allowed.');
  }

  // Allow SELECT and WITH queries only.
  if (!/^(SELECT|WITH)\b/i.test(queryWithoutTrailingSemicolon)) {
    throw new Error('Only SELECT queries are allowed.');
  }

  // Reject SQL comments.
  if (
    queryWithoutTrailingSemicolon.includes('--') ||
    queryWithoutTrailingSemicolon.includes('/*')
  ) {
    throw new Error('SQL comments are not allowed.');
  }

  return queryWithoutTrailingSemicolon;
};

export const executePracticeQuery = async (query) => {
  const safeQuery = validateSQLQuery(query);

  const result = await practicePool.query(safeQuery);

  return {
    columns: result.fields.map((field) => field.name),
    rows: result.rows,
    rowCount: result.rowCount,
  };
};
