# QueryCraft – SQL Query Learning and Practice Platform

**QueryCraft** is a full-stack web application designed to make SQL learning interactive, practical, and engaging. It provides a structured environment where students and beginners can learn SQL concepts, write and execute queries, solve coding challenges, receive AI-powered assistance, and track their learning progress.

The platform combines interactive SQL tutorials, a browser-based SQL editor, automatic answer evaluation, personalized learning statistics, and AI-powered support to help users strengthen their database skills.

## 🎯 Objectives

- Make SQL learning interactive and beginner-friendly.
- Provide structured SQL courses and tutorials.
- Allow users to write and execute SQL queries in an online playground.
- Automatically evaluate SQL answers using test cases.
- Provide feedback and points based on query performance.
- Offer AI-powered assistance for SQL-related questions.
- Track learning progress, achievements, and activity streaks.
- Encourage consistent learning through daily challenges and reminders.

## ✨ Key Features

### 1. User Authentication and Profile Management
- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Personalized user profiles.
- Update profile information.
- Protected routes for authenticated users.

### 2. Interactive SQL Courses
- Structured SQL courses for beginners and learners.
- Course overview and detailed course content.
- Course enrollment functionality.
- Organized SQL topics with explanations and practical examples.
- Track learning through enrolled courses.

### 3. SQL Tutorials
- Topic-wise SQL tutorials.
- Beginner-friendly explanations.
- Practical SQL examples.
- Tutorial navigation and filtering.
- Concepts covering SQL fundamentals and advanced topics.

### 4. SQL Playground
- Browser-based SQL editor powered by Monaco Editor.
- Write and execute SQL queries.
- View query results in tabular format.
- Display query execution time.
- Handle invalid and empty queries with meaningful feedback.
- Restricted SQL execution environment for practice.
- Sample database information for practice questions.

### 5. Practice Questions and Challenges
- Collection of 50 SQL practice questions.
- Questions organized by difficulty.
- Sample input and expected output.
- Submit SQL answers for automatic evaluation.
- Test-case-based answer verification.
- Feedback for correct and incorrect submissions.
- Points awarded for successfully solving questions.
- Track attempted and solved questions.

### 6. AI SQL Assistant
- Gemini-powered AI SQL Assistant.
- Ask SQL-related questions in natural language.
- Get explanations of SQL concepts and query-related help.
- Receive AI-generated guidance for learning and problem-solving.
- Persistent conversation history.
- Clear error handling when the AI provider is unavailable or its usage quota is exhausted.

### 7. Database Explorer
- Explore available practice database tables.
- View table columns and data types.
- Inspect relationships between tables.
- Switch between database tables.

### 8. Dashboard and Progress Tracking
- Personalized dashboard with learning statistics.
- Track attempted and successfully solved questions.
- Monitor total points and success rate.
- View recent learning activity.
- Weekly and monthly progress charts.
- Calendar-based learning activity.
- Track current and longest learning streaks.

### 9. Achievements and Points
- Earn points by successfully solving SQL questions.
- Unlock achievements based on learning milestones.
- Track achievements and learning performance.
- Maintain progress across sessions.

### 10. Preferences and Learning Reminders
- Dark and light theme preferences.
- Save user preferences.
- Configure learning reminder settings.
- Track reminder activity and dismissal for the day.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Frontend development server and build tool |
| JavaScript | Application logic |
| Tailwind CSS | Styling and responsive UI |
| HTML5 and CSS3 | Web structure and presentation |
| Node.js | Backend runtime |
| Express.js | REST API development |
| PostgreSQL | Relational database management |
| node-postgres (`pg`) | PostgreSQL database connectivity |
| JWT | User authentication |
| bcrypt | Password hashing |
| Monaco Editor | SQL code editor |
| Recharts | Progress charts and visualizations |
| Gemini API | AI-powered SQL assistance |
| Git and GitHub | Version control and source code management |

## 🏗️ System Architecture

QueryCraft follows a client-server architecture.

1. **Frontend:** React and Vite provide the user interface, SQL editor, learning modules, dashboard, and interactive features.
2. **Backend:** Node.js and Express handle authentication, user management, SQL execution, answer evaluation, progress tracking, and AI assistant requests.
3. **Database:** PostgreSQL stores user information, learning activity, questions, submissions, course information, achievements, and preferences.
4. **SQL Execution and Evaluation:** The backend executes practice queries in a restricted database environment and evaluates submitted answers using test cases.
5. **AI Integration:** The Gemini API provides AI-powered SQL explanations and assistance.

## 🔄 Application Workflow

1. The user registers or logs into QueryCraft.
2. The dashboard displays personalized learning statistics.
3. The user explores SQL courses, tutorials, or practice questions.
4. The user writes SQL queries in the SQL Playground.
5. The backend executes the query against the practice database.
6. For submitted answers, the system compares the result with expected test-case outputs.
7. The platform displays feedback and awards points for successful submissions.
8. Learning activity, achievements, and progress statistics are updated.
9. The user can use the AI SQL Assistant for additional SQL guidance.

## 📂 Project Structure

```text
QueryCraft/
│
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── lib/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── tests/
│   │
│   ├── server.js
│   └── .env.example
│
├── README.md
└── .gitignore
```

*Note: The structure above describes the main application areas. Individual files and folders may vary as development continues.*

## 🚀 Installation and Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- Git
- VS Code or another code editor
- Gemini API key for AI Assistant functionality

### Step 1: Clone the Repository

```bash
git clone https://github.com/Srushti2515/QueryCraft.git
cd QueryCraft
```

### Step 2: Install Frontend Dependencies

```bash
cd client
npm install
```

### Step 3: Install Backend Dependencies

Open another terminal from the project root:

```bash
cd server
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

Configure the following variables:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=querycraft_db
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=1d

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_configured_gemini_model
GEMINI_REQUEST_TIMEOUT_MS=20000
```

Replace the placeholder values with your local configuration. Use a valid Gemini API key for AI Assistant functionality.

**Important:** Never upload your `.env` file, database password, JWT secret, or Gemini API key to GitHub.

### Step 5: Configure PostgreSQL

1. Install and start PostgreSQL.
2. Create the database configured in `DB_NAME`.
3. Configure the database credentials in `server/.env`.
4. Apply the project's database schema and required migrations or initialization scripts before starting the application.

### Step 6: Start the Backend

From the `server` directory:

```bash
npm run dev
```

### Step 7: Start the Frontend

From the `client` directory:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## 🧪 Testing

QueryCraft includes automated integration tests for important application functionality.

Run the following commands from the `server` directory:

```bash
npm run test:course-enrollments
npm run test:streak-reminders
npm run test:sql-submissions
npm run test:ai-assistant
```

To run the frontend progress activity tests:

```bash
cd client
npm run test:progress-activity
```

To check frontend code quality and build the application:

```bash
npm run lint
npm run build
```

## 🔐 Security Considerations

- Passwords are hashed using bcrypt.
- JWT authentication protects user-specific resources.
- User data is accessed through authenticated backend routes.
- Database credentials and API keys are stored in environment variables.
- SQL execution uses a restricted practice database environment.
- SQL operations are subject to backend validation and execution restrictions.
- Query execution is protected with appropriate limits and error handling.
- AI provider errors are handled without exposing sensitive configuration.
- User-specific progress and learning records are isolated by authentication.

## 🔮 Future Enhancements

- Student leaderboard and competitive SQL rankings.
- Downloadable learning progress reports.
- Course completion certificates.
- Additional SQL datasets and advanced challenges.
- Advanced SQL query optimization and performance analysis.
- More personalized learning recommendations.

## 🎓 Project Information

| Detail | Description |
|---|---|
| Project Name | QueryCraft |
| Project Type | Full-Stack Web Application |
| Domain | Web Development and Database Management |
| Frontend | React.js and Vite |
| Backend | Node.js and Express.js |
| Database | PostgreSQL |
| AI Integration | Gemini API |
| Target Audience | Students, beginners, and SQL learners |
| Development Level | Beginner to Intermediate |

## 👩‍💻 Developed By

**QueryCraft – SQL Query Learning and Practice Platform**

Developed as an academic full-stack web development project.

---

**Learn SQL. Practice Queries. Track Your Progress.**
