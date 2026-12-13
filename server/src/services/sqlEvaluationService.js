import practicePool from '../config/practiceDb.js';

const APPROVED_SCHEMA = 'practice';
export const APPROVED_PRACTICE_TABLES = Object.freeze([
  'students',
  'employees',
  'departments',
  'orders',
]);
const APPROVED_TABLES = new Set(APPROVED_PRACTICE_TABLES);
const MAX_RESULT_ROWS = 500;
const STATEMENT_TIMEOUT_MS = 5000;
export const FIXTURE_TABLE_DEFINITIONS = {
  students: [
    ['id', 'INTEGER'], ['name', 'TEXT'], ['email', 'TEXT'],
    ['department', 'TEXT'], ['marks', 'INTEGER'], ['city', 'TEXT'],
  ],
  employees: [
    ['id', 'INTEGER'], ['name', 'TEXT'], ['salary', 'NUMERIC'],
    ['department_id', 'INTEGER'], ['job_role', 'TEXT'], ['manager_id', 'INTEGER'],
  ],
  departments: [['id', 'INTEGER'], ['department_name', 'TEXT']],
  orders: [
    ['id', 'INTEGER'], ['customer_id', 'INTEGER'], ['order_date', 'DATE'],
    ['status', 'TEXT'], ['total_amount', 'NUMERIC'],
  ],
  products: [
    ['id', 'INTEGER'], ['product_name', 'TEXT'], ['price', 'NUMERIC'],
    ['category_id', 'INTEGER'],
  ],
  customers: [
    ['id', 'INTEGER'], ['name', 'TEXT'], ['city', 'TEXT'], ['email', 'TEXT'],
  ],
  order_items: [
    ['id', 'INTEGER'], ['order_id', 'INTEGER'], ['product_id', 'INTEGER'],
    ['quantity', 'INTEGER'], ['unit_price', 'NUMERIC'],
  ],
  categories: [['id', 'INTEGER'], ['category_name', 'TEXT']],
  payments: [
    ['id', 'INTEGER'], ['order_id', 'INTEGER'], ['amount', 'NUMERIC'],
    ['payment_method', 'TEXT'],
  ],
  courses: [['id', 'INTEGER'], ['course_name', 'TEXT']],
  student_courses: [
    ['id', 'INTEGER'], ['student_id', 'INTEGER'], ['course_id', 'INTEGER'],
  ],
};
const MAX_FIXTURE_ROWS_PER_TABLE = 1000;

export const resolveFixtureTableDefinitions = (overrides = null) => {
  const resolved = Object.fromEntries(
    Object.entries(FIXTURE_TABLE_DEFINITIONS).map(([tableName, columns]) => [
      tableName,
      columns.map(([columnName, dataType]) => [columnName, dataType]),
    ])
  );
  if (overrides === null || overrides === undefined) return resolved;
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw createSafeQueryError('The question table schema is not available.', 503);
  }

  for (const [tableName, columns] of Object.entries(overrides)) {
    const approvedColumns = FIXTURE_TABLE_DEFINITIONS[tableName];
    if (!approvedColumns || !Array.isArray(columns) || columns.length === 0) {
      throw createSafeQueryError('The question table schema is not available.', 503);
    }
    const seen = new Set();
    for (const definition of columns) {
      if (
        !Array.isArray(definition)
        || definition.length !== 2
        || !approvedColumns.some(([columnName, dataType]) => (
          columnName === definition[0] && dataType === definition[1]
        ))
        || seen.has(definition[0])
      ) {
        throw createSafeQueryError('The question table schema is not available.', 503);
      }
      seen.add(definition[0]);
    }
    resolved[tableName] = columns.map(([columnName, dataType]) => [columnName, dataType]);
  }
  return resolved;
};

export const getReferencedFixtureTableNames = (sql) => {
  if (typeof sql !== 'string') return [];
  const names = new Set();
  const relationPattern = /\b(?:FROM|JOIN)\s+(?:[a-z_][\w$]*\.)?"?([a-z_][\w$]*)"?/gi;
  for (const match of sql.matchAll(relationPattern)) {
    const name = match[1].toLowerCase();
    if (Object.hasOwn(FIXTURE_TABLE_DEFINITIONS, name)) names.add(name);
  }
  return [...names];
};

export const resultRowsAsObjects = (result) => ({
  columns: result.columns,
  rows: result.rows.map((row) => Object.fromEntries(
    result.columns.map((column, index) => {
      const value = row[index];
      const dataTypeId = result.fields?.[index]?.dataTypeID;
      if (value instanceof Date && dataTypeId === 1082) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        return [column, `${year}-${month}-${day}`];
      }
      if (value instanceof Date && dataTypeId === 1114) {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        const hours = String(value.getHours()).padStart(2, '0');
        const minutes = String(value.getMinutes()).padStart(2, '0');
        const seconds = String(value.getSeconds()).padStart(2, '0');
        return [column, `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`];
      }
      return [column, value ?? null];
    })
  )),
});

const SAFE_FUNCTIONS = new Set([
  'abs', 'avg', 'array_agg', 'bool_and', 'bool_or', 'btrim', 'ceil',
  'ceiling', 'char_length', 'character_length', 'concat', 'concat_ws',
  'count', 'date_bin', 'date_part', 'date_trunc', 'dense_rank', 'exp',
  'first_value', 'floor', 'greatest', 'grouping', 'initcap', 'json_agg',
  'jsonb_agg', 'lag', 'last_value', 'lead', 'least', 'left', 'length',
  'ln', 'log', 'lower', 'ltrim', 'make_date', 'make_interval', 'max',
  'min', 'mod', 'nth_value', 'now', 'nullif', 'octet_length', 'percent_rank',
  'percentile_cont', 'percentile_disc', 'power', 'rank', 'repeat', 'replace',
  'reverse', 'right', 'round', 'row_number', 'rtrim', 'sign', 'split_part',
  'sqrt', 'string_agg', 'substr', 'substring', 'sum', 'to_char', 'to_date',
  'to_number', 'translate', 'trim', 'trunc', 'upper',
]);

const SPECIAL_SQL_FORMS = new Set([
  'all', 'any', 'array', 'as', 'cast', 'collation', 'cube', 'exists', 'extract',
  'filter', 'for', 'from', 'group', 'in', 'lateral', 'materialized', 'not',
  'overlay', 'over', 'row', 'select', 'sets', 'substring', 'trim', 'values',
  'within',
]);

const FORBIDDEN_OPERATIONS = new Set([
  'abort', 'alter', 'analyze', 'begin', 'call', 'checkpoint', 'close', 'cluster',
  'comment', 'commit', 'copy', 'create', 'deallocate', 'declare', 'delete',
  'discard', 'drop', 'execute', 'explain', 'grant', 'insert',
  'into', 'listen', 'load', 'lock', 'merge', 'move', 'notify', 'prepare',
  'refresh', 'reindex', 'release', 'reset', 'revoke', 'rollback', 'savepoint',
  'security', 'set', 'show', 'start', 'truncate', 'unlisten', 'update', 'vacuum',
]);
const FORBIDDEN_SESSION_IDENTIFIERS = new Set([
  'current_catalog',
  'current_database',
  'current_role',
  'current_schema',
  'current_user',
  'session_user',
  'user',
]);

const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  'ETIMEDOUT',
  'EAI_AGAIN',
]);

const createSafeQueryError = (message, statusCode = 400, details = {}) => {
  const error = new Error(message);
  error.safeMessage = message;
  error.statusCode = statusCode;
  Object.assign(error, details);
  return error;
};

const readQuotedString = (source, start, escapeBackslashes = false) => {
  let index = start + 1;

  while (index < source.length) {
    if (escapeBackslashes && source[index] === '\\') {
      index += 2;
      continue;
    }

    if (source[index] === "'") {
      if (source[index + 1] === "'") {
        index += 2;
        continue;
      }

      return index + 1;
    }

    index += 1;
  }

  return source.length;
};

const tokenizeSingleStatement = (query) => {
  if (typeof query !== 'string' || !query.trim()) {
    throw createSafeQueryError('Please enter a SQL query.');
  }

  const source = query.trim();
  const tokens = [];
  let index = 0;
  let normalizedQuery = source;

  while (index < source.length) {
    const character = source[index];

    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    if (
      (character === '-' && source[index + 1] === '-') ||
      (character === '/' && source[index + 1] === '*')
    ) {
      throw createSafeQueryError('SQL comments are not allowed.');
    }

    if (character === ';') {
      if (source.slice(index + 1).trim()) {
        throw createSafeQueryError('Only one SQL statement is allowed.');
      }

      normalizedQuery = source.slice(0, index).trim();
      break;
    }

    if (character === "'") {
      const escapeBackslashes =
        /[eE]/.test(source[index - 1] || '') &&
        (index < 2 || !/[A-Za-z0-9_$]/.test(source[index - 2]));
      index = readQuotedString(source, index, escapeBackslashes);
      tokens.push({ type: 'literal', value: '' });
      continue;
    }

    if (character === '"') {
      let value = '';
      index += 1;

      while (index < source.length) {
        if (source[index] === '"') {
          if (source[index + 1] === '"') {
            value += '"';
            index += 2;
            continue;
          }

          index += 1;
          break;
        }

        value += source[index];
        index += 1;
      }

      tokens.push({ type: 'identifier', value: value.toLowerCase() });
      continue;
    }

    if (character === '$') {
      const delimiter = source.slice(index).match(/^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/)?.[0];

      if (delimiter) {
        const closingIndex = source.indexOf(delimiter, index + delimiter.length);
        index = closingIndex === -1 ? source.length : closingIndex + delimiter.length;
        tokens.push({ type: 'literal', value: '' });
        continue;
      }
    }

    const word = source.slice(index).match(/^[A-Za-z_][A-Za-z0-9_$]*/)?.[0];
    if (word) {
      tokens.push({ type: 'word', value: word.toLowerCase() });
      index += word.length;
      continue;
    }

    const number = source.slice(index).match(/^\d+(?:\.\d+)?/)?.[0];
    if (number) {
      tokens.push({ type: 'number', value: number });
      index += number.length;
      continue;
    }

    tokens.push({ type: 'punctuation', value: character });
    index += 1;
  }

  const firstToken = tokens[0];
  if (firstToken?.type !== 'word' || !['select', 'with'].includes(firstToken.value)) {
    throw createSafeQueryError('Only read-only SELECT queries are allowed.');
  }

  if (
    tokens.some(
      (token) =>
        token.type === 'word' &&
        (FORBIDDEN_OPERATIONS.has(token.value) ||
          FORBIDDEN_SESSION_IDENTIFIERS.has(token.value))
    )
  ) {
    throw createSafeQueryError(
      'This operation is not allowed. The Playground only accepts read-only SELECT queries.'
    );
  }

  for (let tokenIndex = 0; tokenIndex < tokens.length - 1; tokenIndex += 1) {
    const token = tokens[tokenIndex];
    const nextToken = tokens[tokenIndex + 1];
    if (!['word', 'identifier'].includes(token.type) || nextToken.value !== '(') {
      continue;
    }

    const functionName = token.value;
    const isQualified = tokens[tokenIndex - 1]?.value === '.';
    if (isQualified) {
      const schemaToken = tokens[tokenIndex - 2];
      if (schemaToken?.value !== 'pg_catalog') {
        throw createSafeQueryError(
          'Only built-in PostgreSQL functions are available in the Playground.'
        );
      }
    }

    if (!isQualified && SPECIAL_SQL_FORMS.has(functionName)) continue;

    if (!SAFE_FUNCTIONS.has(functionName)) {
      throw createSafeQueryError(
        'That SQL function is not available in the Playground. Use standard SQL functions and aggregates.'
      );
    }
  }

  return normalizedQuery;
};

const assertReadOnlyPracticeRole = async (client) => {
  const roleResult = await client.query(`
    SELECT current_user AS role_name,
           r.rolsuper AS is_superuser,
           r.rolcreaterole AS can_create_roles,
           r.rolcreatedb AS can_create_databases,
           r.rolreplication AS can_replicate,
           r.rolbypassrls AS can_bypass_row_security,
           has_database_privilege(current_user, current_database(), 'CREATE') AS can_create_in_database
    FROM pg_roles r
    WHERE r.rolname = current_user
  `);
  const role = roleResult.rows[0];

  const schemasResult = await client.query(`
    SELECT n.nspname AS schema_name,
           has_schema_privilege(current_user, n.oid, 'USAGE') AS can_use,
           has_schema_privilege(current_user, n.oid, 'CREATE') AS can_create
    FROM pg_namespace n
    WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND n.nspname NOT LIKE 'pg_toast%'
      AND n.nspname NOT LIKE 'pg_temp_%'
    ORDER BY n.nspname
  `);

  const tablesResult = await client.query(`
    SELECT n.nspname AS schema_name,
           c.relname AS table_name,
           has_table_privilege(current_user, c.oid, 'SELECT') AS can_select,
           has_table_privilege(current_user, c.oid, 'INSERT') AS can_insert,
           has_table_privilege(current_user, c.oid, 'UPDATE') AS can_update,
           has_table_privilege(current_user, c.oid, 'DELETE') AS can_delete,
           has_table_privilege(current_user, c.oid, 'TRUNCATE') AS can_truncate,
           has_table_privilege(current_user, c.oid, 'REFERENCES') AS can_reference,
           has_table_privilege(current_user, c.oid, 'TRIGGER') AS can_trigger
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r', 'p', 'v', 'm', 'f')
      AND n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND n.nspname NOT LIKE 'pg_toast%'
      AND n.nspname NOT LIKE 'pg_temp_%'
    ORDER BY n.nspname, c.relname
  `);

  const elevatedRolesResult = await client.query(`
    SELECT r.rolname
    FROM pg_roles r
    WHERE r.rolname = ANY($1::text[])
      AND pg_has_role(current_user, r.oid, 'MEMBER')
  `, [[
    'pg_read_all_data',
    'pg_write_all_data',
    'pg_read_server_files',
    'pg_write_server_files',
    'pg_execute_server_program',
    'pg_signal_backend',
    'pg_read_all_settings',
    'pg_read_all_stats',
    'pg_stat_scan_tables',
    'pg_monitor',
    'pg_checkpoint',
    'pg_maintain',
  ]]);

  const sequencesResult = await client.query(`
    SELECT c.relname AS sequence_name,
           n.nspname AS schema_name,
           has_sequence_privilege(current_user, c.oid, 'USAGE') AS can_use,
           has_sequence_privilege(current_user, c.oid, 'SELECT') AS can_select,
           has_sequence_privilege(current_user, c.oid, 'UPDATE') AS can_update
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'S'
      AND n.nspname NOT IN ('pg_catalog', 'information_schema')
      AND n.nspname NOT LIKE 'pg_toast%'
      AND n.nspname NOT LIKE 'pg_temp_%'
  `);

  const allowedTableKeys = new Set(
    [...APPROVED_TABLES].map((tableName) => `${APPROVED_SCHEMA}.${tableName}`)
  );
  const seenAllowedTables = new Set();
  const hasUnexpectedTablePrivilege = tablesResult.rows.some((table) => {
    const tableKey = `${table.schema_name}.${table.table_name}`;
    const isApprovedTable = allowedTableKeys.has(tableKey);

    if (isApprovedTable && table.can_select) seenAllowedTables.add(tableKey);

    return (
      (table.can_select && !isApprovedTable) ||
      table.can_insert ||
      table.can_update ||
      table.can_delete ||
      table.can_truncate ||
      table.can_reference ||
      table.can_trigger
    );
  });
  const practiceSchema = schemasResult.rows.find(
    (schema) => schema.schema_name === APPROVED_SCHEMA
  );
  const hasSchemaCreationPrivilege = schemasResult.rows.some(
    (schema) => schema.can_create
  );

  if (
    !role ||
    role.role_name !== process.env.PRACTICE_DB_USER ||
    role.is_superuser ||
    role.can_create_roles ||
    role.can_create_databases ||
    role.can_replicate ||
    role.can_bypass_row_security ||
    role.can_create_in_database ||
    !practiceSchema?.can_use ||
    hasSchemaCreationPrivilege ||
    hasUnexpectedTablePrivilege ||
    seenAllowedTables.size !== APPROVED_TABLES.size ||
    elevatedRolesResult.rows.length > 0 ||
    sequencesResult.rows.some(
      (sequence) => sequence.can_use || sequence.can_select || sequence.can_update
    )
  ) {
    throw createSafeQueryError(
      'The practice database is not configured with the required read-only role and table permissions.',
      503
    );
  }
};

const assertSafePlan = (plan, { allowFixtureTables = false } = {}) => {
  if (!plan || typeof plan !== 'object') {
    throw createSafeQueryError('The query could not be safely validated.');
  }

  const visitPlan = (node) => {
    if (['ModifyTable', 'LockRows'].includes(node['Node Type'])) {
      throw createSafeQueryError(
        'This operation is not allowed. The Playground only accepts read-only SELECT queries.'
      );
    }

    if (node['Relation Name']) {
      const tableName = node['Relation Name'];
      const isPersistentPracticeTable =
        !allowFixtureTables &&
        node.Schema === APPROVED_SCHEMA &&
        APPROVED_TABLES.has(tableName);
      const isApprovedFixtureTable =
        allowFixtureTables &&
        (node.Schema === 'pg_temp' || /^pg_temp_\d+$/.test(node.Schema || '')) &&
        Object.hasOwn(FIXTURE_TABLE_DEFINITIONS, tableName);

      if (!isPersistentPracticeTable && !isApprovedFixtureTable) {
        throw createSafeQueryError(
          'Only the approved practice tables can be queried in the Playground.',
          400
        );
      }
    }

    for (const child of node.Plans || []) visitPlan(child);
  };

  visitPlan(plan);
};

const mapDatabaseError = (error, executionTimeMs) => {
  const databaseCode = error?.code;
  const isConnectionError =
    (typeof databaseCode === 'string' &&
      (databaseCode.startsWith('08') ||
        ['57P01', '57P02', '57P03'].includes(databaseCode) ||
        CONNECTION_CODES.has(databaseCode))) ||
    /connection terminated|connection timeout|failed to connect/i.test(
      error?.message || ''
    );

  if (isConnectionError) {
    return createSafeQueryError(
      'The database connection is temporarily unavailable. Please try again in a moment.',
      503,
      { executionTimeMs, databaseCode }
    );
  }

  const safeMessageByCode = {
    '25006': 'Only read-only SELECT queries are allowed.',
    '42601': 'There is a SQL syntax error. Check your keywords, commas, and parentheses.',
    '42501': 'This query uses a table or operation that is not permitted.',
    '42702': 'That column name is ambiguous. Use a table name or alias before the column.',
    '42703': 'That column could not be found. Check the column name and try again.',
    '42P01': 'That table could not be found. Check the table name and try again.',
    '3F000': 'That schema could not be found. Check the schema and table names.',
    '57014': 'This query took too long to finish. Try simplifying it or limiting the rows returned.',
  };
  const statusCode =
    databaseCode === '42501' ? 403 :
      ['42601', '42702', '42703', '42P01', '3F000', '25006', '57014'].includes(databaseCode)
        ? 400
        : 500;

  return createSafeQueryError(
    safeMessageByCode[databaseCode] ||
      'Something went wrong while running your query. Please try again.',
    statusCode,
    { executionTimeMs, databaseCode }
  );
};

export const executePracticeQuery = async (query) => {
  const safeQuery = tokenizeSingleStatement(query);
  const limitedQuery =
    `SELECT * FROM (${safeQuery}) AS querycraft_result LIMIT ${MAX_RESULT_ROWS + 1}`;

  const client = await practicePool.connect().catch((error) => {
    throw mapDatabaseError(error);
  });
  let transactionOpen = false;
  let executionTimeMs;

  try {
    await client.query('BEGIN TRANSACTION READ ONLY');
    transactionOpen = true;
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    await client.query('SET LOCAL search_path TO pg_catalog, practice');
    await assertReadOnlyPracticeRole(client);

    const explainResult = await client.query({
      text: `EXPLAIN (FORMAT JSON, VERBOSE TRUE) ${limitedQuery}`,
      queryMode: 'extended',
    });
    const planDocument = explainResult.rows[0]?.['QUERY PLAN']?.[0];
    assertSafePlan(planDocument?.Plan);

    const startedAt = process.hrtime.bigint();
    let result;
    try {
      result = await client.query({ text: limitedQuery, queryMode: 'extended' });
    } catch (error) {
      executionTimeMs = Number(
        (Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(2)
      );
      throw error;
    }
    executionTimeMs = Number(
      (Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(2)
    );

    await client.query('COMMIT');
    transactionOpen = false;

    const rows = result.rows.slice(0, MAX_RESULT_ROWS);
    return {
      columns: result.fields.map((field) => field.name),
      rows,
      rowCount: rows.length,
      truncated: result.rows.length > MAX_RESULT_ROWS,
      rowLimit: MAX_RESULT_ROWS,
      executionTimeMs,
    };
  } catch (error) {
    if (transactionOpen) {
      await client.query('ROLLBACK').catch(() => {});
    }

    if (error.safeMessage) {
      if (
        Number.isFinite(executionTimeMs) &&
        !Number.isFinite(error.executionTimeMs)
      ) {
        error.executionTimeMs = executionTimeMs;
      }
      throw error;
    }

    throw mapDatabaseError(error, executionTimeMs);
  } finally {
    client.release();
  }
};

const limitedQuery = (safeQuery) =>
  `SELECT * FROM (${safeQuery}) AS querycraft_result LIMIT ${MAX_RESULT_ROWS + 1}`;

const loadTemporaryFixture = async (client, fixtureData, tableDefinitions) => {
  if (!fixtureData || typeof fixtureData !== 'object' || Array.isArray(fixtureData)) {
    throw createSafeQueryError('The question test data is not available.', 503);
  }

  await client.query('BEGIN');
  try {
    for (const [tableName, columns] of Object.entries(tableDefinitions)) {
      const definitions = columns.map(([name, type]) => `${name} ${type}`).join(', ');
      await client.query(
        `CREATE TEMP TABLE IF NOT EXISTS ${tableName} (${definitions}) ON COMMIT PRESERVE ROWS`
      );
    }

    const tableNames = Object.keys(tableDefinitions);
    await client.query(`TRUNCATE TABLE ${tableNames.map((name) => `pg_temp.${name}`).join(', ')}`);

    for (const [tableName, columns] of Object.entries(tableDefinitions)) {
      const rows = fixtureData[tableName];
      if (!Array.isArray(rows) || rows.length > MAX_FIXTURE_ROWS_PER_TABLE) {
        throw createSafeQueryError('The question test data is not available.', 503);
      }

      const fixtureRows = [];
      for (const row of rows) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) {
          throw createSafeQueryError('The question test data is not available.', 503);
        }
        fixtureRows.push(Object.fromEntries(
          columns.map(([columnName]) => [columnName, row[columnName] ?? null])
        ));
      }

      if (fixtureRows.length) {
        const columnNames = columns.map(([columnName]) => columnName).join(', ');
        const recordDefinitions = columns
          .map(([columnName, type]) => `${columnName} ${type}`)
          .join(', ');
        await client.query({
          text: `INSERT INTO pg_temp.${tableName} (${columnNames})
                 SELECT ${columnNames}
                 FROM jsonb_to_recordset($1::jsonb) AS fixture_rows(${recordDefinitions})`,
          values: [JSON.stringify(fixtureRows)],
          queryMode: 'extended',
        });
      }
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  }
};

const cleanupTemporaryFixture = async (client) => {
  await client.query('BEGIN');
  try {
    const tableNames = Object.keys(FIXTURE_TABLE_DEFINITIONS);
    for (const tableName of tableNames) {
      await client.query(`DROP TABLE IF EXISTS pg_temp.${tableName}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  }
};

const explainAndRunReadOnly = async (client, query, allowFixtureTables, isStudentQuery) => {
  const safeQuery = tokenizeSingleStatement(query);
  const wrappedQuery = limitedQuery(safeQuery);

  try {
    const explainResult = await client.query({
      text: `EXPLAIN (FORMAT JSON, VERBOSE TRUE) ${wrappedQuery}`,
      queryMode: 'extended',
    });
    const planDocument = explainResult.rows[0]?.['QUERY PLAN']?.[0];
    assertSafePlan(planDocument?.Plan, { allowFixtureTables });
  } catch (error) {
    if (error.safeMessage) {
      if (isStudentQuery && (error.statusCode || 400) < 500) {
        error.isStudentQueryError = true;
      }
      throw error;
    }
    const mappedError = mapDatabaseError(error);
    if (isStudentQuery && mappedError.statusCode < 500) {
      mappedError.isStudentQueryError = true;
    }
    throw mappedError;
  }

  const startedAt = process.hrtime.bigint();
  try {
    const result = await client.query({
      text: wrappedQuery,
      queryMode: 'extended',
      rowMode: 'array',
    });
    return {
      fields: result.fields,
      columns: result.fields.map((field) => field.name),
      rows: result.rows.slice(0, MAX_RESULT_ROWS),
      truncated: result.rows.length > MAX_RESULT_ROWS,
      executionTimeMs: Number(
        (Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(2)
      ),
    };
  } catch (error) {
    const executionTimeMs = Number(
      (Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(2)
    );
    const mappedError = mapDatabaseError(error, executionTimeMs);
    if (isStudentQuery && mappedError.statusCode < 500) {
      mappedError.isStudentQueryError = true;
    }
    throw mappedError;
  }
};

export const evaluateQuestionFixture = async (
  studentQuery,
  expectedQueries,
  fixtureData,
  tableDefinitionOverrides = null
) => {
  let safeStudentQuery;
  try {
    safeStudentQuery = tokenizeSingleStatement(studentQuery);
  } catch (error) {
    if (error.safeMessage) error.isStudentQueryError = true;
    throw error;
  }

  let safeExpectedQueries;
  try {
    safeExpectedQueries = expectedQueries.map((query) => tokenizeSingleStatement(query));
  } catch {
    throw createSafeQueryError('Question test configuration could not be evaluated.', 503);
  }
  let tableDefinitions;
  try {
    tableDefinitions = resolveFixtureTableDefinitions(tableDefinitionOverrides);
  } catch {
    throw createSafeQueryError('Question test configuration could not be evaluated.', 503);
  }
  const client = await practicePool.connect().catch((error) => {
    throw mapDatabaseError(error);
  });
  let fixtureLoaded = false;
  let readOnlyTransactionOpen = false;
  let discardClient = false;

  try {
    await assertReadOnlyPracticeRole(client);
    const tempPrivilege = await client.query(
      `SELECT has_database_privilege(current_user, current_database(), 'TEMP') AS can_create_temporary_tables`
    );
    if (!tempPrivilege.rows[0]?.can_create_temporary_tables) {
      throw createSafeQueryError(
        'Question evaluation requires temporary-table permission for the restricted practice role.',
        503
      );
    }

    await loadTemporaryFixture(client, fixtureData, tableDefinitions);
    fixtureLoaded = true;
    await client.query('BEGIN TRANSACTION READ ONLY');
    readOnlyTransactionOpen = true;
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    await client.query('SET LOCAL search_path TO pg_catalog, pg_temp');

    const expectedResults = [];
    for (const expectedQuery of safeExpectedQueries) {
      try {
        expectedResults.push(
          await explainAndRunReadOnly(client, expectedQuery, true, false)
        );
      } catch (error) {
        console.error(
          'Question reference query failed:',
          error.databaseCode || error.code || 'ReferenceQueryError'
        );
        throw createSafeQueryError('Question test configuration could not be evaluated.', 503);
      }
    }

    let actualResult;
    try {
      actualResult = await explainAndRunReadOnly(
        client,
        safeStudentQuery,
        true,
        true
      );
    } catch (error) {
      if (error.isStudentQueryError) throw error;
      throw error;
    }

    await client.query('COMMIT');
    readOnlyTransactionOpen = false;
    return {
      expectedResults,
      actualResult,
      executionTimeMs: actualResult.executionTimeMs,
    };
  } catch (error) {
    if (readOnlyTransactionOpen) {
      await client.query('ROLLBACK').catch(() => {});
      readOnlyTransactionOpen = false;
    }

    if (error.isStudentQueryError) throw error;
    if (error.safeMessage) throw error;
    throw mapDatabaseError(error);
  } finally {
    if (fixtureLoaded) {
      await cleanupTemporaryFixture(client).catch(() => {
        discardClient = true;
      });
    }
    client.release(discardClient);
  }
};

export const executeQuestionFixtureQuery = async (
  studentQuery,
  fixtureData,
  tableDefinitionOverrides = null
) => evaluateQuestionFixture(studentQuery, [], fixtureData, tableDefinitionOverrides);
