const questionRows = [
  [1, 'Retrieve All Student Records', 'SELECT', 'Easy', 10],
  [2, 'Select Each Student’s Name and Email', 'SELECT', 'Easy', 10],
  [3, 'Find Unique Departments', 'DISTINCT', 'Easy', 10],
  [4, 'Retrieve Employee Details', 'SELECT', 'Easy', 10],
  [5, 'Find Unique Job Roles', 'DISTINCT', 'Easy', 10],
  [6, 'List Product Names and Prices', 'SELECT', 'Easy', 20],
  [7, 'List Unique Customer Cities', 'DISTINCT', 'Easy', 20],
  [8, 'Display Order IDs, Customers, and Dates', 'SELECT', 'Easy', 30],
  [9, 'Find Students Scoring Above 75', 'WHERE', 'Easy', 10],
  [10, 'Find Employees in the IT Department', 'WHERE', 'Easy', 10],
  [11, 'Find Products Priced Below 500', 'WHERE', 'Easy', 10],
  [12, 'Find Orders with Delivered Status', 'WHERE', 'Easy', 10],
  [13, 'Find Employees Earning 30,000 to 60,000', 'WHERE', 'Medium', 20],
  [14, 'Find Students in Mumbai or Pune', 'WHERE', 'Medium', 20],
  [15, 'Find Customers with NULL Email Addresses', 'WHERE', 'Medium', 20],
  [16, 'Find Products Outside the 100 to 1,000 Price Range', 'WHERE', 'Hard', 30],
  [17, 'Sort Employees by Salary from Highest to Lowest', 'ORDER BY', 'Easy', 10],
  [18, 'Sort Student Names Alphabetically', 'ORDER BY', 'Easy', 10],
  [19, 'Find the Five Highest-Priced Products', 'LIMIT', 'Easy', 15],
  [20, 'Sort Orders from Newest to Oldest', 'ORDER BY', 'Easy', 20],
  [21, 'Find the Three Lowest Non-NULL Salaries', 'LIMIT', 'Medium', 20],
  [22, 'Sort Employees by Department and Salary', 'ORDER BY', 'Medium', 30],
  [23, 'Count All Students', 'COUNT', 'Easy', 10],
  [24, 'Calculate Average Employee Salary', 'AVG', 'Easy', 10],
  [25, 'Find the Highest Product Price', 'MAX', 'Easy', 10],
  [26, 'Calculate Total Order Sales', 'SUM', 'Medium', 20],
  [27, 'Find the Lowest Employee Salary', 'MIN', 'Easy', 20],
  [28, 'Count Completed Orders', 'COUNT', 'Easy', 20],
  [29, 'Calculate Average Product Price', 'AVG', 'Medium', 20],
  [30, 'Calculate Order Sales Total and Average', 'SUM', 'Medium', 30],
  [31, 'Count Students in Each Department', 'GROUP BY', 'Easy', 15],
  [32, 'Calculate Average Salary by Department', 'GROUP BY', 'Medium', 15],
  [33, 'Count Employees by Job Role', 'GROUP BY', 'Medium', 20],
  [34, 'Find Departments with More Than Five Employees', 'HAVING', 'Medium', 25],
  [35, 'Find Customers with More Than Two Orders', 'HAVING', 'Medium', 25],
  [36, 'Calculate Monthly Order Sales', 'GROUP BY', 'Hard', 30],
  [37, 'Find Categories with Revenue Above 50,000', 'HAVING', 'Hard', 30],
  [38, 'List Employees and Department Names', 'JOIN', 'Easy', 15],
  [39, 'List Orders with Customer Names', 'JOIN', 'Easy', 15],
  [40, 'List Students and Their Courses', 'JOIN', 'Medium', 25],
  [41, 'Find Customers with No Orders', 'JOIN', 'Medium', 25],
  [42, 'List Products and Category Names', 'JOIN', 'Easy', 25],
  [43, 'List Employees and Their Manager Names', 'JOIN', 'Hard', 35],
  [44, 'Find Products That Have Never Been Ordered', 'JOIN', 'Medium', 35],
  [45, 'List Customer Payment Details', 'JOIN', 'Hard', 35],
  [46, 'Find the Second-Highest Distinct Salary', 'Subqueries', 'Easy', 20],
  [47, 'Find Employees Earning Above Average Salary', 'Subqueries', 'Medium', 25],
  [48, 'Find Highest-Paid Employee(s) in Every Department', 'Subqueries', 'Medium', 30],
  [49, 'Find Products Priced Above Average', 'Subqueries', 'Medium', 35],
  [50, 'Find Customers Above Average Order Count', 'Subqueries', 'Hard', 40],
];

const questionDetails = {
  1: {
    description: 'Return every column and every row from the students table. This is a basic SELECT task with no filtering or sorting.',
    requirements: 'Use the question dataset table students. Keep all six columns and all student rows.',
  },
  2: {
    description: 'Show each student’s name and email address from the students table. Return exactly those two columns for every student.',
    requirements: 'Return columns in this order: name, email. Do not remove duplicate rows or filter students.',
  },
  3: {
    description: 'List the department values represented by students, with each department appearing only once.',
    requirements: 'Read department from students and remove duplicate values. A NULL department, if present, remains one distinct result.',
  },
  4: {
    description: 'Return the complete employee records from this question’s employees table. The question dataset contains the four columns shown in its sample schema.',
    requirements: 'Return all employees and all four columns: id, name, salary, department_id. Do not filter rows; row sorting is not required.',
  },
  5: {
    description: 'Show the job roles used by employees, returning each role once.',
    requirements: 'Return one column named job_role from employees and remove duplicate roles.',
  },
  6: {
    description: 'Display the name and price of every product in the products table.',
    requirements: 'Return product_name followed by price. Include every product without filtering or sorting.',
  },
  7: {
    description: 'List each city represented in the customers table once, including a single NULL result if a customer has no city.',
    requirements: 'Return one column named city and remove duplicate values.',
  },
  8: {
    description: 'Display the identifying fields for every order: its id, customer_id, and order_date.',
    requirements: 'Return columns in the order id, customer_id, order_date. Include every order; ordering is not required.',
  },
  9: {
    description: 'Find students whose marks are strictly greater than 75. Show each matching student’s id, name, and marks.',
    requirements: 'Use students. A mark of exactly 75 does not qualify. Return id, name, marks.',
  },
  10: {
    description: 'Find employees assigned to the IT department. Use the department name, not a hardcoded employee id, to identify the department.',
    requirements: 'Join employees.department_id to departments.id and keep rows where department_name is IT. Return employee id, name, salary.',
  },
  11: {
    description: 'Find products priced below 500 and show their product names and prices.',
    requirements: 'Use a strict price < 500 condition. A product priced exactly 500 is excluded.',
  },
  12: {
    description: 'Show orders whose status is Delivered, including the order id, customer id, date, status, and total amount.',
    requirements: 'Use an exact status match for Delivered. Return id, customer_id, order_date, status, total_amount.',
  },
  13: {
    description: 'Find employees whose salary is between 30,000 and 60,000, including both endpoints. Show their id, name, and salary.',
    requirements: 'Use the inclusive range 30000 through 60000 on employees.salary. Return id, name, salary.',
  },
  14: {
    description: 'Find students who live in Mumbai or Pune. Show each matching student’s id, name, and city.',
    requirements: 'Match city against Mumbai and Pune only. Return id, name, city.',
  },
  15: {
    description: 'Find customers whose email is SQL NULL and show their id, name, and email. Empty strings are not NULL.',
    requirements: 'Use customers.email IS NULL. Do not treat an empty string as a missing email.',
  },
  16: {
    description: 'Find products priced below 100 or above 1,000. Show each product name and price; prices at either boundary are excluded.',
    requirements: 'Use price < 100 OR price > 1000. Return product_name, price.',
  },
  17: {
    description: 'List employee names and salaries from highest salary to lowest. Follow PostgreSQL’s default descending NULL placement.',
    requirements: 'Return name, salary and sort by salary DESC. Preserve rows whose salary is NULL.',
  },
  18: {
    description: 'List student names alphabetically from A to Z. Place NULL names after non-NULL names.',
    requirements: 'Return name from students ordered ASC NULLS LAST.',
  },
  19: {
    description: 'Return the five products with the highest prices, with the most expensive product first.',
    requirements: 'Return product_name, price. Sort price descending with NULL prices last, then limit the result to five rows.',
  },
  20: {
    description: 'List orders from newest to oldest by order_date. Orders without a date, if any, should appear last.',
    requirements: 'Return id, customer_id, order_date and sort DESC NULLS LAST.',
  },
  21: {
    description: 'Find the three lowest non-NULL employee salaries and show the employee names and salaries.',
    requirements: 'Exclude NULL salaries, sort salary ascending, and return at most three rows.',
  },
  22: {
    description: 'Show each employee with their department name and salary. Sort by department name A to Z, then salary from low to high, with NULL salaries last.',
    requirements: 'Join employees.department_id to departments.id. Return name, department_name, salary in that order.',
  },
  23: {
    description: 'Calculate how many rows are in the students table.',
    requirements: 'Return one row and one column named total_students using COUNT(*).',
  },
  24: {
    description: 'Calculate the average non-NULL salary across employees.',
    requirements: 'Return one row and one column named average_salary. Use AVG(salary); SQL AVG ignores NULL values.',
  },
  25: {
    description: 'Find the highest non-NULL price in the products table.',
    requirements: 'Return one row and one column named maximum_price using MAX(price).',
  },
  26: {
    description: 'Calculate the sum of the total_amount values across all orders.',
    requirements: 'Return one row and one column named total_sales using SUM(total_amount). NULL amounts are ignored by SUM.',
  },
  27: {
    description: 'Find the lowest non-NULL salary among employees.',
    requirements: 'Return one row and one column named minimum_salary using MIN(salary).',
  },
  28: {
    description: 'Count orders whose status is exactly Completed.',
    requirements: 'Return one row and one column named completed_orders. Do not count Delivered or other statuses.',
  },
  29: {
    description: 'Calculate the average non-NULL product price.',
    requirements: 'Return one row and one column named average_price using AVG(price).',
  },
  30: {
    description: 'Calculate both total sales and the average order amount across the orders table.',
    requirements: 'Return total_sales followed by average_sale. Use SUM(total_amount) and AVG(total_amount); NULL amounts are ignored.',
  },
  31: {
    description: 'Count students in each department. Return one row per department value.',
    requirements: 'Group students by department and return department, student_count. Include a NULL department group if present.',
  },
  32: {
    description: 'For every department that has employees, calculate the average employee salary.',
    requirements: 'Join employees.department_id to departments.id. Return department_name, average_salary and group by department name.',
  },
  33: {
    description: 'Count employees in each job role and return one row per role.',
    requirements: 'Group employees by job_role. Return job_role, employee_count.',
  },
  34: {
    description: 'Find departments with more than five employees and show the employee count for each qualifying department.',
    requirements: 'Join employees to departments, group by department_name, and keep groups with COUNT(*) > 5.',
  },
  35: {
    description: 'Find customers with more than two matching orders. Show each customer’s id, name, and order count.',
    requirements: 'Join customers to orders by customer_id, group by customer id and name, and keep counts greater than 2.',
  },
  36: {
    description: 'Calculate total sales for each calendar month represented in orders.',
    requirements: 'Group by DATE_TRUNC month of order_date and return month, total_sales. SUM ignores NULL amounts.',
  },
  37: {
    description: 'Calculate revenue by product category using quantity multiplied by unit_price, and show categories above 50,000 in revenue.',
    requirements: 'Join order_items to products and categories by their ids. Group by category_name and keep SUM(quantity * unit_price) > 50000.',
  },
  38: {
    description: 'Show the name of each employee together with the name of their department.',
    requirements: 'Join employees.department_id to departments.id. Return name, department_name.',
  },
  39: {
    description: 'Show each order id alongside the name of the customer who placed it.',
    requirements: 'Join orders.customer_id to customers.id. Return order id and customer name.',
  },
  40: {
    description: 'List the students enrolled in each course by showing the student name and course name.',
    requirements: 'Join student_courses to students and courses using student_id and course_id. Return name, course_name.',
  },
  41: {
    description: 'Find customers who have no matching orders. Show their id and name.',
    requirements: 'Use customers and test for the absence of rows in orders with the same customer_id. Return id, name.',
  },
  42: {
    description: 'Display each product with the name of its category.',
    requirements: 'Join products.category_id to categories.id. Return product_name, category_name.',
  },
  43: {
    description: 'Show every employee and their manager’s name. Employees without a manager must still appear with a NULL manager_name.',
    requirements: 'Use a LEFT self-join from employees.manager_id to the manager row id. Return employee_name, manager_name.',
  },
  44: {
    description: 'Find products that do not appear in any order_items row. Show product id and product name.',
    requirements: 'Return products with no order_items row whose product_id matches products.id. Return id, product_name.',
  },
  45: {
    description: 'Show customer name and email together with payment amount and payment method for payments attached to their orders.',
    requirements: 'Join customers to orders by customer_id and orders to payments by order_id. Return name, email, amount, payment_method.',
  },
  46: {
    description: 'Find the second-highest distinct non-NULL salary. Repeated salary values count as one salary level.',
    requirements: 'Return one column named salary. Sort distinct non-NULL salaries descending and select the second value.',
  },
  47: {
    description: 'Find employees whose non-NULL salary is above the average salary across all employees.',
    requirements: 'Return id, name, salary. Compare each salary with a subquery using AVG(salary).',
  },
  48: {
    description: 'Find the highest-paid employee or employees in each department. Include ties at the department maximum.',
    requirements: 'Join employees to departments and compare each salary with the maximum salary for that employee’s department. Return name, department_name, salary.',
  },
  49: {
    description: 'Find products priced above the average product price.',
    requirements: 'Return product_name, price and compare price with a subquery using AVG(price).',
  },
  50: {
    description: 'Find customers whose number of orders is greater than the average order count per customer. Customers with no orders count as zero.',
    requirements: 'Use a LEFT JOIN so customers without orders are included in the counts. Return id, name, order_count.',
  },
};

export const questionSchemaOverrides = {
  4: {
    employees: [
      ['id', 'INTEGER'],
      ['name', 'TEXT'],
      ['salary', 'NUMERIC'],
      ['department_id', 'INTEGER'],
    ],
  },
};

const questionContent = questionRows.map(([id, title, topic, difficulty, points]) => {
  const details = questionDetails[id];
  if (!details) throw new Error(`Missing public problem details for question ${id}.`);
  return {
    id,
    title,
    description: details.description,
    requirements: details.requirements,
    topic,
    difficulty,
    points,
  };
});

const tableData = (rows) => ({
  students: rows.students,
  employees: rows.employees,
  departments: rows.departments,
  orders: rows.orders,
  products: rows.products,
  customers: rows.customers,
  order_items: rows.order_items,
  categories: rows.categories,
  payments: rows.payments,
  courses: rows.courses,
  student_courses: rows.student_courses,
});

export const questionTestFixtures = [
  {
    key: 'practice-baseline-v1',
    data: tableData({
      students: [
        { id: 1, name: 'Aarav Sharma', email: 'aarav@example.com', department: 'Computer Science', marks: 88, city: 'Mumbai' },
        { id: 2, name: 'Priya Patil', email: 'priya@example.com', department: 'Information Technology', marks: 92, city: 'Pune' },
        { id: 3, name: 'Rahul Verma', email: 'rahul@example.com', department: 'Computer Science', marks: 79, city: 'Bengaluru' },
        { id: 4, name: 'Sneha Kulkarni', email: 'sneha@example.com', department: 'Electronics', marks: 85, city: 'Mumbai' },
        { id: 5, name: 'Arjun Mehta', email: 'arjun@example.com', department: 'Information Technology', marks: 72, city: 'Pune' },
        { id: 6, name: 'Meera Nair', email: 'meera@example.com', department: 'Human Resources', marks: 65, city: 'Delhi' },
        { id: 7, name: 'Kabir Rao', email: 'kabir@example.com', department: 'Computer Science', marks: 75, city: 'Hyderabad' },
        { id: 8, name: 'Diya Shah', email: 'diya@example.com', department: 'Information Technology', marks: 91, city: 'Mumbai' },
      ],
      employees: [
        { id: 1, name: 'Ananya Iyer', salary: 72000, department_id: 1, job_role: 'Manager', manager_id: null },
        { id: 2, name: 'Rohan Das', salary: 65000, department_id: 1, job_role: 'Analyst', manager_id: 1 },
        { id: 3, name: 'Isha Menon', salary: 58000, department_id: 1, job_role: 'Analyst', manager_id: 1 },
        { id: 4, name: 'Dev Kapoor', salary: 45000, department_id: 1, job_role: 'Engineer', manager_id: 1 },
        { id: 5, name: 'Tara Bose', salary: 39000, department_id: 1, job_role: 'Engineer', manager_id: 1 },
        { id: 6, name: 'Karan Gill', salary: 32000, department_id: 1, job_role: 'Intern', manager_id: 2 },
        { id: 7, name: 'Neha Sood', salary: 88000, department_id: 2, job_role: 'Manager', manager_id: null },
        { id: 8, name: 'Om Joshi', salary: 52000, department_id: 2, job_role: 'Analyst', manager_id: 7 },
        { id: 9, name: 'Pari Khanna', salary: 61000, department_id: 3, job_role: 'Lead', manager_id: null },
        { id: 10, name: 'Veer Rao', salary: 28000, department_id: 3, job_role: 'Intern', manager_id: 9 },
      ],
      departments: [
        { id: 1, department_name: 'IT' },
        { id: 2, department_name: 'Sales' },
        { id: 3, department_name: 'Human Resources' },
        { id: 4, department_name: 'Finance' },
      ],
      orders: [
        { id: 1, customer_id: 1, order_date: '2024-01-15', status: 'Completed', total_amount: 30000 },
        { id: 2, customer_id: 1, order_date: '2024-02-10', status: 'Delivered', total_amount: 25000 },
        { id: 3, customer_id: 1, order_date: '2024-02-20', status: 'Delivered', total_amount: 42000 },
        { id: 4, customer_id: 2, order_date: '2024-03-05', status: 'Completed', total_amount: 5000 },
        { id: 5, customer_id: 3, order_date: '2024-03-12', status: 'Delivered', total_amount: 12000 },
        { id: 6, customer_id: 3, order_date: '2024-04-02', status: 'Completed', total_amount: 60000 },
        { id: 7, customer_id: 4, order_date: '2024-04-20', status: 'Cancelled', total_amount: 2000 },
        { id: 8, customer_id: 2, order_date: '2024-05-01', status: 'Delivered', total_amount: 7000 },
      ],
      products: [
        { id: 1, product_name: 'Phone', price: 800, category_id: 1 },
        { id: 2, product_name: 'Laptop', price: 1800, category_id: 1 },
        { id: 3, product_name: 'Mouse', price: 25, category_id: 2 },
        { id: 4, product_name: 'Chair', price: 350, category_id: 3 },
        { id: 5, product_name: 'Monitor', price: 450, category_id: 2 },
        { id: 6, product_name: 'Camera', price: 1200, category_id: 1 },
        { id: 7, product_name: 'Notebook', price: 15, category_id: 4 },
      ],
      customers: [
        { id: 1, name: 'Aditi Rao', city: 'Mumbai', email: 'aditi@example.com' },
        { id: 2, name: 'Bhavik Shah', city: 'Pune', email: 'bhavik@example.com' },
        { id: 3, name: 'Charu Das', city: 'Mumbai', email: null },
        { id: 4, name: 'Dinesh Kumar', city: 'Delhi', email: 'dinesh@example.com' },
        { id: 5, name: 'Esha Nair', city: 'Chennai', email: 'esha@example.com' },
      ],
      order_items: [
        { id: 1, order_id: 1, product_id: 1, quantity: 60, unit_price: 800 },
        { id: 2, order_id: 2, product_id: 2, quantity: 30, unit_price: 1800 },
        { id: 3, order_id: 3, product_id: 3, quantity: 100, unit_price: 25 },
        { id: 4, order_id: 4, product_id: 4, quantity: 20, unit_price: 350 },
        { id: 5, order_id: 5, product_id: 5, quantity: 40, unit_price: 450 },
        { id: 6, order_id: 6, product_id: 6, quantity: 10, unit_price: 1200 },
      ],
      categories: [
        { id: 1, category_name: 'Electronics' },
        { id: 2, category_name: 'Accessories' },
        { id: 3, category_name: 'Furniture' },
        { id: 4, category_name: 'Stationery' },
      ],
      payments: [
        { id: 1, order_id: 1, amount: 30000, payment_method: 'Card' },
        { id: 2, order_id: 2, amount: 25000, payment_method: 'UPI' },
        { id: 3, order_id: 4, amount: 5000, payment_method: 'Cash' },
        { id: 4, order_id: 6, amount: 60000, payment_method: 'Card' },
      ],
      courses: [
        { id: 1, course_name: 'SQL Foundations' },
        { id: 2, course_name: 'Data Analysis' },
        { id: 3, course_name: 'Database Design' },
      ],
      student_courses: [
        { id: 1, student_id: 1, course_id: 1 },
        { id: 2, student_id: 1, course_id: 2 },
        { id: 3, student_id: 2, course_id: 1 },
        { id: 4, student_id: 3, course_id: 3 },
        { id: 5, student_id: 4, course_id: 2 },
      ],
    }),
  },
  {
    key: 'practice-edge-v1',
    data: tableData({
      students: [
        { id: 1, name: 'Asha', email: null, department: 'IT', marks: 75, city: null },
        { id: 2, name: 'Bala', email: 'bala@example.com', department: 'IT', marks: 75, city: 'Mumbai' },
        { id: 3, name: null, email: 'chandra@example.com', department: null, marks: null, city: 'Mumbai' },
      ],
      employees: [
        { id: 1, name: 'Edge Manager', salary: 70000, department_id: 1, job_role: 'Lead', manager_id: null },
        { id: 2, name: 'Null Salary', salary: null, department_id: 1, job_role: 'Analyst', manager_id: 1 },
        { id: 3, name: 'Second Lead', salary: 70000, department_id: 2, job_role: 'Lead', manager_id: 1 },
      ],
      departments: [
        { id: 1, department_name: 'IT' },
        { id: 2, department_name: 'Sales' },
        { id: 3, department_name: 'Empty Department' },
      ],
      orders: [
        { id: 1, customer_id: 1, order_date: '2025-01-01', status: 'Completed', total_amount: 0 },
        { id: 2, customer_id: 1, order_date: '2025-01-01', status: 'Delivered', total_amount: null },
        { id: 3, customer_id: 2, order_date: '2025-02-01', status: null, total_amount: -5 },
      ],
      products: [
        { id: 1, product_name: 'Free Item', price: 0, category_id: 1 },
        { id: 2, product_name: 'Free Item', price: null, category_id: 1 },
        { id: 3, product_name: 'Premium Item', price: 2000, category_id: 2 },
      ],
      customers: [
        { id: 1, name: 'Customer One', city: '', email: null },
        { id: 2, name: 'Customer Two', city: 'Mumbai', email: 'two@example.com' },
        { id: 3, name: 'Customer Three', city: null, email: null },
      ],
      order_items: [
        { id: 1, order_id: 1, product_id: 3, quantity: 51, unit_price: 1000 },
        { id: 2, order_id: 2, product_id: 1, quantity: 0, unit_price: 0 },
      ],
      categories: [
        { id: 1, category_name: 'Uncategorized' },
        { id: 2, category_name: 'Premium' },
      ],
      payments: [
        { id: 1, order_id: 1, amount: 0, payment_method: 'Cash' },
        { id: 2, order_id: 2, amount: null, payment_method: 'Card' },
      ],
      courses: [
        { id: 1, course_name: 'SQL Foundations' },
      ],
      student_courses: [
        { id: 1, student_id: 1, course_id: 1 },
      ],
    }),
  },
];

export const questionReferenceQueries = {
  1: 'SELECT * FROM students',
  2: 'SELECT name, email FROM students',
  3: 'SELECT DISTINCT department FROM students',
  4: 'SELECT * FROM employees',
  5: 'SELECT DISTINCT job_role FROM employees',
  6: 'SELECT product_name, price FROM products',
  7: 'SELECT DISTINCT city FROM customers',
  8: 'SELECT id, customer_id, order_date FROM orders',
  9: 'SELECT id, name, marks FROM students WHERE marks > 75',
  10: 'SELECT e.id, e.name, e.salary FROM employees e JOIN departments d ON d.id = e.department_id WHERE d.department_name = \'IT\'',
  11: 'SELECT product_name, price FROM products WHERE price < 500',
  12: 'SELECT id, customer_id, order_date, status, total_amount FROM orders WHERE status = \'Delivered\'',
  13: 'SELECT id, name, salary FROM employees WHERE salary BETWEEN 30000 AND 60000',
  14: 'SELECT id, name, city FROM students WHERE city IN (\'Mumbai\', \'Pune\')',
  15: 'SELECT id, name, email FROM customers WHERE email IS NULL',
  16: 'SELECT product_name, price FROM products WHERE price < 100 OR price > 1000',
  17: 'SELECT name, salary FROM employees ORDER BY salary DESC',
  18: 'SELECT name FROM students ORDER BY name ASC NULLS LAST',
  19: 'SELECT product_name, price FROM products ORDER BY price DESC NULLS LAST LIMIT 5',
  20: 'SELECT id, customer_id, order_date FROM orders ORDER BY order_date DESC NULLS LAST',
  21: 'SELECT name, salary FROM employees WHERE salary IS NOT NULL ORDER BY salary ASC LIMIT 3',
  22: 'SELECT e.name, d.department_name, e.salary FROM employees e JOIN departments d ON d.id = e.department_id ORDER BY d.department_name ASC, e.salary ASC NULLS LAST',
  23: 'SELECT COUNT(*) AS total_students FROM students',
  24: 'SELECT AVG(salary) AS average_salary FROM employees',
  25: 'SELECT MAX(price) AS maximum_price FROM products',
  26: 'SELECT SUM(total_amount) AS total_sales FROM orders',
  27: 'SELECT MIN(salary) AS minimum_salary FROM employees',
  28: 'SELECT COUNT(*) AS completed_orders FROM orders WHERE status = \'Completed\'',
  29: 'SELECT AVG(price) AS average_price FROM products',
  30: 'SELECT SUM(total_amount) AS total_sales, AVG(total_amount) AS average_sale FROM orders',
  31: 'SELECT department, COUNT(*) AS student_count FROM students GROUP BY department',
  32: 'SELECT d.department_name, AVG(e.salary) AS average_salary FROM employees e JOIN departments d ON d.id = e.department_id GROUP BY d.department_name',
  33: 'SELECT job_role, COUNT(*) AS employee_count FROM employees GROUP BY job_role',
  34: 'SELECT d.department_name, COUNT(*) AS employee_count FROM employees e JOIN departments d ON d.id = e.department_id GROUP BY d.department_name HAVING COUNT(*) > 5',
  35: 'SELECT c.id, c.name, COUNT(o.id) AS order_count FROM customers c JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name HAVING COUNT(o.id) > 2',
  36: 'SELECT DATE_TRUNC(\'month\', order_date)::date AS month, SUM(total_amount) AS total_sales FROM orders GROUP BY DATE_TRUNC(\'month\', order_date)',
  37: 'SELECT c.category_name, SUM(oi.quantity * oi.unit_price) AS total_revenue FROM order_items oi JOIN products p ON p.id = oi.product_id JOIN categories c ON c.id = p.category_id GROUP BY c.category_name HAVING SUM(oi.quantity * oi.unit_price) > 50000',
  38: 'SELECT e.name, d.department_name FROM employees e JOIN departments d ON d.id = e.department_id',
  39: 'SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id',
  40: 'SELECT s.name, c.course_name FROM student_courses sc JOIN students s ON s.id = sc.student_id JOIN courses c ON c.id = sc.course_id',
  41: 'SELECT c.id, c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)',
  42: 'SELECT p.product_name, c.category_name FROM products p JOIN categories c ON c.id = p.category_id',
  43: 'SELECT e.name AS employee_name, m.name AS manager_name FROM employees e LEFT JOIN employees m ON m.id = e.manager_id',
  44: 'SELECT p.id, p.product_name FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)',
  45: 'SELECT c.name, c.email, p.amount, p.payment_method FROM customers c JOIN orders o ON o.customer_id = c.id JOIN payments p ON p.order_id = o.id',
  46: 'SELECT DISTINCT salary FROM employees WHERE salary IS NOT NULL ORDER BY salary DESC OFFSET 1 LIMIT 1',
  47: 'SELECT id, name, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees)',
  48: 'SELECT e.name, d.department_name, e.salary FROM employees e JOIN departments d ON d.id = e.department_id WHERE e.salary = (SELECT MAX(e2.salary) FROM employees e2 WHERE e2.department_id = e.department_id)',
  49: 'SELECT product_name, price FROM products WHERE price > (SELECT AVG(price) FROM products)',
  50: 'WITH order_counts AS (SELECT c.id, c.name, COUNT(o.id) AS order_count FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name) SELECT id, name, order_count FROM order_counts WHERE order_count > (SELECT AVG(order_count) FROM order_counts)',
};

export const orderedQuestionIds = new Set([17, 18, 19, 20, 21, 22]);
export const questionSeedRows = questionContent;
