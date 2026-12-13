import { additionalLessons, lessonDetails, sampleDatabaseTables as baseSampleDatabaseTables, sampleTableSets as baseSampleTableSets } from './courseLessonContent.js';
import { expandedLessons, expandedSampleTables, expandedSampleTableSets } from './expandedCourseContent.js';

export const sampleDatabaseTables = { ...baseSampleDatabaseTables, ...expandedSampleTables };
export const sampleTableSets = { ...baseSampleTableSets, ...expandedSampleTableSets };

const tutorialLessonIds = new Set([
  'introduction-to-sql', 'database-and-tables', 'select-and-distinct',
  'where-and-filtering', 'order-by-and-limit', 'aggregate-functions',
  'group-by-and-having', 'sql-joins', 'subqueries',
  'constraints-and-relationships', 'case-statements', 'views-and-indexes',
]);
const tutorialCourseTitles = {
  'introduction-to-sql': 'SQL Foundations',
  'database-and-tables': 'SQL Foundations',
  'select-and-distinct': 'SQL Foundations',
  'where-and-filtering': 'SQL Foundations',
  'order-by-and-limit': 'SQL Foundations',
  'aggregate-functions': 'Querying and Analysis',
  'group-by-and-having': 'Querying and Analysis',
  'case-statements': 'Querying and Analysis',
  'sql-joins': 'Relational SQL',
  subqueries: 'Relational SQL',
  'constraints-and-relationships': 'Relational SQL',
  'views-and-indexes': 'Relational SQL',
};

const baseLessons = [
  {
    id: 'introduction-to-sql',
    title: 'Introduction to SQL',
    category: 'SQL Basics',
    difficulty: 'Beginner',
    duration: '15 min',
    description: 'Understand what SQL is and how it communicates with relational databases.',
    explanation:
      'SQL (Structured Query Language) is the standard language for reading and changing data in relational databases. A query tells the database which data you want, while statements such as CREATE, INSERT, UPDATE and DELETE change database objects or records.',
    syntax: 'SELECT column_name FROM table_name;',
    example: 'SELECT title FROM books;',
    output: [
      ['title'],
      ['The Pragmatic Programmer'],
      ['Clean Code'],
    ],
    tip: 'SQL keywords are not case-sensitive, but writing them in uppercase makes queries easier to read.',
  },
  {
    id: 'database-and-tables',
    title: 'Database and Tables',
    category: 'SQL Basics',
    difficulty: 'Beginner',
    duration: '20 min',
    description: 'Learn how databases organize records into tables, columns and rows.',
    explanation:
      'A database stores related information. Inside it, tables organize data into rows and columns. Each column has a defined data type, and each row represents one record. A table name is used in queries to identify where the data lives.',
    syntax: 'CREATE TABLE table_name (column_name data_type, ...);',
    example:
      'CREATE TABLE students (\n  id INTEGER,\n  name TEXT,\n  age INTEGER\n);',
    output: [
      ['Result'],
      ['Table "students" created'],
    ],
    tip: 'Choose descriptive table and column names, and use one table for one kind of entity.',
  },
  {
    id: 'select-and-distinct',
    title: 'SELECT and DISTINCT',
    category: 'SQL Basics',
    difficulty: 'Beginner',
    duration: '25 min',
    description: 'Retrieve specific columns and remove duplicate rows from query results.',
    explanation:
      'SELECT chooses the columns to display, and FROM identifies the table. Use * to return every column, or list column names to return only the data you need. DISTINCT removes repeated values from the result set.',
    syntax: 'SELECT DISTINCT column_name FROM table_name;',
    example: 'SELECT DISTINCT department FROM employees;',
    output: [
      ['department'],
      ['Engineering'],
      ['Marketing'],
      ['Finance'],
    ],
    tip: 'Select only the columns you need. This keeps results easier to understand and can improve performance.',
  },
  {
    id: 'where-and-filtering',
    title: 'WHERE and Filtering',
    category: 'SQL Basics',
    difficulty: 'Beginner',
    duration: '25 min',
    description: 'Use conditions to return only rows that match your criteria.',
    explanation:
      'WHERE filters rows before they are returned. Comparison operators such as =, >, < and <> test values. AND requires every condition to be true, while OR requires at least one condition to be true.',
    syntax: 'SELECT columns FROM table_name WHERE condition;',
    example:
      "SELECT name, salary FROM employees\nWHERE department = 'Engineering' AND salary >= 70000;",
    output: [
      ['name', 'salary'],
      ['Asha', '78000'],
      ['Daniel', '82000'],
    ],
    tip: 'Use parentheses around mixed AND/OR conditions so the intended evaluation order is clear.',
  },
  {
    id: 'order-by-and-limit',
    title: 'ORDER BY and LIMIT',
    category: 'SQL Basics',
    difficulty: 'Beginner',
    duration: '20 min',
    description: 'Sort query results and restrict the number of rows returned.',
    explanation:
      'ORDER BY sorts results by one or more columns. ASC sorts from smallest to largest and is the default; DESC reverses the order. LIMIT caps the number of returned rows, which is useful when you only need the top or first records.',
    syntax:
      'SELECT columns FROM table_name ORDER BY column_name DESC LIMIT number;',
    example:
      'SELECT name, score FROM students\nORDER BY score DESC\nLIMIT 3;',
    output: [
      ['name', 'score'],
      ['Mina', '96'],
      ['Leo', '93'],
      ['Sara', '91'],
    ],
    tip: 'Use ORDER BY before LIMIT. Otherwise the database may return an arbitrary set of rows.',
  },
  {
    id: 'aggregate-functions',
    title: 'Aggregate Functions',
    category: 'SQL Analysis',
    difficulty: 'Beginner to Intermediate',
    duration: '30 min',
    description: 'Summarize many rows with COUNT, SUM, AVG, MIN and MAX.',
    explanation:
      'Aggregate functions calculate one result from a set of rows. COUNT counts rows, SUM adds numeric values, AVG calculates an average, and MIN/MAX find the smallest or largest value. Aggregates ignore NULL values in their input.',
    syntax:
      'SELECT COUNT(column), SUM(column), AVG(column) FROM table_name;',
    example:
      'SELECT COUNT(*) AS employee_count,\n       AVG(salary) AS average_salary\nFROM employees;',
    output: [
      ['employee_count', 'average_salary'],
      ['12', '68450'],
    ],
    tip: 'Use an alias with AS to give an aggregate result a clear, readable column name.',
  },
  {
    id: 'group-by-and-having',
    title: 'GROUP BY and HAVING',
    category: 'SQL Analysis',
    difficulty: 'Beginner to Intermediate',
    duration: '35 min',
    description: 'Create summaries for groups of rows and filter those summaries.',
    explanation:
      'GROUP BY collects rows with the same value into a group. Aggregate functions then calculate one value per group. WHERE filters source rows before grouping, while HAVING filters the grouped results after aggregation.',
    syntax:
      'SELECT column, AGGREGATE(column) FROM table_name\nGROUP BY column HAVING condition;',
    example:
      'SELECT department, COUNT(*) AS employee_count\nFROM employees\nGROUP BY department\nHAVING COUNT(*) >= 3;',
    output: [
      ['department', 'employee_count'],
      ['Engineering', '5'],
      ['Sales', '4'],
    ],
    tip: 'Every non-aggregated column in SELECT should normally appear in GROUP BY.',
  },
  {
    id: 'sql-joins',
    title: 'SQL Joins',
    category: 'Relational SQL',
    difficulty: 'Intermediate',
    duration: '40 min',
    description: 'Combine related rows from two or more tables with JOINs.',
    explanation:
      'A JOIN connects tables using matching key values. INNER JOIN returns only matching rows from both tables. LEFT JOIN keeps every row from the left table and adds matching right-table values where available.',
    syntax:
      'SELECT columns FROM table_a\nJOIN table_b ON table_a.key = table_b.key;',
    example:
      'SELECT students.name, courses.title\nFROM students\nINNER JOIN enrollments ON students.id = enrollments.student_id\nINNER JOIN courses ON courses.id = enrollments.course_id;',
    output: [
      ['name', 'title'],
      ['Asha', 'SQL Foundations'],
      ['Mina', 'SQL Foundations'],
    ],
    tip: 'Always specify the JOIN condition with ON. Missing conditions can create a large Cartesian product.',
  },
  {
    id: 'subqueries',
    title: 'Subqueries',
    category: 'Relational SQL',
    difficulty: 'Intermediate',
    duration: '35 min',
    description: 'Use one query inside another to solve multi-step questions.',
    explanation:
      'A subquery is a SELECT statement nested inside another SQL statement. It can return one value, a list of values, or a temporary result set. Subqueries are useful when the result of one query is needed to filter or calculate another.',
    syntax:
      'SELECT columns FROM table_name\nWHERE column IN (SELECT column FROM table_name WHERE condition);',
    example:
      'SELECT name FROM employees\nWHERE department_id IN (\n  SELECT id FROM departments WHERE location = \'Remote\'\n);',
    output: [
      ['name'],
      ['Asha'],
      ['Daniel'],
    ],
    tip: 'Use IN for a list of values and = only when the subquery is guaranteed to return one value.',
  },
  {
    id: 'constraints-and-relationships',
    title: 'Constraints and Relationships',
    category: 'Database Design',
    difficulty: 'Intermediate',
    duration: '40 min',
    description: 'Protect data quality with keys, constraints and table relationships.',
    explanation:
      'Constraints enforce rules on table data. PRIMARY KEY uniquely identifies rows, FOREIGN KEY links a table to another table, and NOT NULL prevents missing values. UNIQUE prevents duplicate values. Together they express relationships and protect data integrity.',
    syntax:
      'CREATE TABLE child (\n  id INTEGER PRIMARY KEY,\n  parent_id INTEGER REFERENCES parent(id),\n  name TEXT NOT NULL\n);',
    example:
      'CREATE TABLE orders (\n  id INTEGER PRIMARY KEY,\n  customer_id INTEGER NOT NULL,\n  total NUMERIC CHECK (total >= 0),\n  FOREIGN KEY (customer_id) REFERENCES customers(id)\n);',
    output: [
      ['Result'],
      ['Table "orders" created'],
    ],
    tip: 'Choose a stable primary key and use foreign keys when rows in one table refer to rows in another.',
  },
] 

const enrichLesson = (lesson) => {
  const details = lessonDetails[lesson.id] || {};
  return {
    ...lesson,
    ...details,
    title: details.title || lesson.title,
    description: details.introduction || lesson.description,
    examples: details.examples || [],
    durationMinutes: Number.parseInt(lesson.duration, 10) || 15,
    sampleTableNames: details.sampleTableNames || [],
    isTutorial: tutorialLessonIds.has(lesson.id),
    tutorialCourseTitle: tutorialCourseTitles[lesson.id] || null,
  };
};

export const sqlLessons = [
  ...baseLessons.map(enrichLesson),
  ...additionalLessons.map(enrichLesson),
  ...expandedLessons,
];

export const sqlCourses = [
  {
    id: 'sql-fundamentals',
    title: 'SQL Fundamentals and Database Concepts',
    legacyTitles: ['SQL Foundations'],
    shortIntroduction: 'Understand how relational databases store information and how SQL reads it.',
    level: 'Beginner',
    estimatedHours: 2.5,
    description: 'A concept-first introduction to relational databases, records, tables, keys and the role of SQL. Small demonstrations connect each idea to a student register and employee directory.',
    topics: ['Relational database basics', 'Tables, rows and columns', 'Primary and foreign keys', 'Entities and relationships', 'SQL statement families'],
    prerequisites: ['No prior SQL experience is required.'],
    learningOutcomes: [
      'Explain how tables, rows, columns and data types represent application records.',
      'Describe primary keys, foreign keys and one-to-many relationships.',
      'Read simple SQL statements and explain how they interact with a relational database.',
    ],
    sampleTableSet: 'foundations',
    recommended: true,
    lessonIds: ['introduction-to-sql', 'database-and-tables', 'relational-model-and-keys'],
  },
  {
    id: 'relational-design-normalization',
    title: 'Relational Database Design and Normalization',
    shortIntroduction: 'Design dependable tables and reduce repeated or inconsistent data.',
    level: 'Intermediate',
    estimatedHours: 3.5,
    description: 'A theory-focused path through relational modeling, keys, relationships and normalization. A student registration dataset shows how first, second and third normal form reduce update anomalies.',
    topics: ['Relational modeling', 'Keys and relationships', '1NF, 2NF and 3NF', 'Update anomalies', 'Constraints'],
    prerequisites: ['Basic familiarity with tables and records is helpful.'],
    learningOutcomes: [
      'Choose keys that identify rows and express relationships.',
      'Recognize repeating groups and partial or transitive dependencies.',
      'Split a denormalized register into related tables without losing its meaning.',
      'Use constraints to protect the relationships represented by a design.',
    ],
    sampleTableSet: 'design',
    recommended: false,
    lessonIds: [
      'relational-model-and-keys', 'normalization-1nf-3nf', 'constraints-and-relationships',
    ],
  },
  {
    id: 'sql-filtering-retrieval',
    title: 'SQL Queries: Filtering, Sorting and Data Retrieval',
    shortIntroduction: 'Write practical SELECT queries that return exactly the rows and columns a report needs.',
    level: 'Beginner',
    estimatedHours: 3,
    description: 'Practice data retrieval against student, employee and order records. Build from selected columns and aliases to compound filters, deterministic sorting, useful result limits, reusable views and measured index choices.',
    topics: ['SELECT and aliases', 'DISTINCT', 'WHERE / AND / OR / NOT / IN', 'ORDER BY', 'LIMIT', 'Views and indexes'],
    prerequisites: ['SQL Fundamentals and Database Concepts or equivalent experience.'],
    learningOutcomes: ['Select only the fields needed for a report.', 'Combine conditions without changing their intended logic.', 'Sort and limit results in a repeatable way.'],
    sampleTableSet: 'queries',
    recommended: false,
    lessonIds: ['select-and-distinct', 'where-and-filtering', 'order-by-and-limit', 'views-and-indexes'],
  },
  {
    id: 'sql-joins-multitable',
    title: 'SQL Joins and Multi-Table Queries',
    legacyTitles: ['Relational SQL'],
    shortIntroduction: 'Connect related records and build reports across real application tables.',
    level: 'Intermediate',
    estimatedHours: 4,
    description: 'Use INNER, LEFT, RIGHT and FULL joins, then apply join cardinality and report-grain checks to customer, order, product, employee and department data.',
    topics: ['INNER / LEFT / RIGHT / FULL joins', 'Join keys', 'Multi-table reports', 'Join cardinality', 'Zero-activity records'],
    prerequisites: ['Comfort with SELECT, filters and primary/foreign key relationships.'],
    learningOutcomes: [
      'Choose a join type based on which unmatched records must remain.',
      'Follow foreign-key paths through multi-table schemas.',
      'Detect row multiplication before it inflates an aggregate.',
    ],
    sampleTableSet: 'joins',
    recommended: false,
    lessonIds: ['sql-joins', 'constraints-and-relationships', 'multi-table-reporting', 'join-troubleshooting'],
  },
  {
    id: 'sql-aggregates-analysis',
    title: 'SQL Aggregate Functions and Data Analysis',
    legacyTitles: ['Querying and Analysis'],
    shortIntroduction: 'Summarize transactional data into useful business measures and reports.',
    level: 'Intermediate',
    estimatedHours: 4,
    description: 'Use COUNT, SUM, AVG, MIN and MAX, then group and classify records for payroll, customer and product analysis.',
    topics: ['COUNT / SUM / AVG / MIN / MAX', 'GROUP BY', 'HAVING', 'CASE', 'Order and product analysis'],
    prerequisites: ['Comfort with SELECT, WHERE and basic joins.'],
    learningOutcomes: ['Select the right aggregate for a measure.', 'Separate row filtering from group filtering.', 'Build readable customer and product summaries with realistic datasets.'],
    sampleTableSet: 'analysis',
    recommended: false,
    lessonIds: ['aggregate-functions', 'group-by-and-having', 'case-statements', 'ecommerce-analysis'],
  },
  {
    id: 'advanced-sql-analytics',
    title: 'Advanced SQL: Subqueries, CTEs and Window Functions',
    shortIntroduction: 'Build multi-step analysis with nested queries, named result sets and windows.',
    level: 'Advanced',
    estimatedHours: 5,
    description: 'Compare records with scalar and set subqueries, structure reports with CTEs, and rank or accumulate rows with window functions.',
    topics: ['Scalar and set subqueries', 'Common table expressions', 'ROW_NUMBER', 'PARTITION BY', 'Running totals', 'Top-N per group'],
    prerequisites: ['Comfort with joins, aggregates and GROUP BY.'],
    learningOutcomes: ['Choose subqueries for scalar benchmarks and set filters.', 'Break multi-step reports into CTEs.', 'Use windows to rank rows while retaining detail.'],
    sampleTableSet: 'advanced',
    recommended: false,
    lessonIds: ['subqueries', 'common-table-expressions', 'window-functions', 'advanced-sql-analysis'],
  },
  {
    id: 'real-world-sql-projects',
    title: 'Real-World SQL Projects: Student, Employee and E-commerce Databases',
    shortIntroduction: 'Apply SQL to realistic school, payroll and online-store reporting tasks.',
    level: 'Intermediate',
    estimatedHours: 6,
    description: 'Work through three end-to-end project briefs using shared sample records: student performance, employee and department reporting, and customer/order/product analysis.',
    topics: ['Student management', 'Employee and department reporting', 'E-commerce orders', 'Project queries', 'Result validation'],
    prerequisites: ['Comfort with SELECT, filters, joins and aggregate functions.'],
    learningOutcomes: ['Translate business questions into SQL result shapes.', 'Combine filters, joins and aggregates in complete reports.', 'Check query output against realistic sample rows.'],
    sampleTableSet: 'projects',
    recommended: false,
    lessonIds: ['student-management-project', 'employee-reporting-project', 'ecommerce-database-project', 'project-review-validation'],
  },
];

