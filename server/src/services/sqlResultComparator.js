const NUMERIC_TYPES = new Set([20, 21, 23, 700, 701, 1700]);

const normalizeDecimal = (value) => {
  const source = String(value);
  const match = source.match(/^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) return source;

  const negative = match[1] === '-';
  const integer = match[2];
  const fraction = match[3] || '';
  const exponent = Number(match[4] || 0);
  let digits = `${integer}${fraction}`.replace(/^0+/, '') || '0';
  let decimalPlaces = fraction.length - exponent;

  if (decimalPlaces < 0) {
    digits += '0'.repeat(Math.min(-decimalPlaces, 1000));
    decimalPlaces = 0;
  }

  if (decimalPlaces > 0) {
    if (digits.length <= decimalPlaces) {
      digits = `${'0'.repeat(decimalPlaces - digits.length + 1)}${digits}`;
    }
    const splitAt = digits.length - decimalPlaces;
    digits = `${digits.slice(0, splitAt)}.${digits.slice(splitAt)}`;
    digits = digits.replace(/0+$/, '').replace(/\.$/, '');
  }

  const normalized = digits || '0';
  return negative && normalized !== '0' ? `-${normalized}` : normalized;
};

const stableJson = (value) => {
  if (Array.isArray(value)) return value.map(stableJson);
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value.toISOString();
    if (Buffer.isBuffer(value)) return value.toString('base64');
    return Object.keys(value)
      .sort()
      .reduce((normalized, key) => {
        normalized[key] = stableJson(value[key]);
        return normalized;
      }, {});
  }
  return value;
};

const normalizeCell = (value, typeId) => {
  if (value === null || value === undefined) return { type: 'null' };
  if (NUMERIC_TYPES.has(typeId)) {
    return { type: 'number', value: normalizeDecimal(value) };
  }
  if (value instanceof Date) return { type: 'date', value: value.toISOString() };
  if (Buffer.isBuffer(value)) return { type: 'binary', value: value.toString('base64') };
  if (typeof value === 'object') {
    return { type: 'json', value: stableJson(value) };
  }
  return { type: typeof value, value };
};

const rowKey = (row, fields) => JSON.stringify(
  row.map((value, index) => normalizeCell(value, fields[index]?.dataTypeID))
);

export const resultsMatch = (expected, actual, orderMatters) => {
  if (
    expected.truncated || actual.truncated ||
    expected.columns.length !== actual.columns.length ||
    expected.rows.length !== actual.rows.length
  ) {
    return false;
  }

  const expectedKeys = expected.rows.map((row) => rowKey(row, expected.fields));
  const actualKeys = actual.rows.map((row) => rowKey(row, actual.fields));

  if (orderMatters) {
    return expectedKeys.every((key, index) => key === actualKeys[index]);
  }

  expectedKeys.sort();
  actualKeys.sort();
  return expectedKeys.every((key, index) => key === actualKeys[index]);
};
