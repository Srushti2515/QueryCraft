# QueryCraft – SQL Query Learning and Practice Platform

**QueryCraft** is a full-stack web application designed to help students and beginners learn, practice, and improve their SQL skills through interactive lessons, coding challenges, real-time query execution, and performance tracking.

The platform provides a practical environment where users can write SQL queries, execute them against practice datasets, check their answers, earn points, and monitor their learning progress.

## 🎯 Objectives

- Make SQL learning interactive and beginner-friendly.
- Provide a platform to practice SQL queries.
- Allow users to execute queries and view results.
- Automatically evaluate query outputs.
- Track student scores and learning progress.
- Help users improve their database and SQL problem-solving skills.

## ✨ Key Features

### 1. User Authentication
- User registration and login.
- Secure password management.
- Personalized student dashboard.

### 2. SQL Learning Modules
- Structured SQL tutorials.
- Topics such as SELECT, WHERE, ORDER BY, GROUP BY, JOIN, and subqueries.
- Examples and practice exercises.

### 3. Interactive SQL Editor
- Write SQL queries in an online editor.
- Syntax highlighting using Monaco Editor.
- Execute queries against practice databases.
- Display query results in tabular format.

### 4. Automatic Answer Evaluation
- Compare query output with expected results.
- Display correct and incorrect status.
- Provide error messages for invalid queries.

### 5. Score Management
- Award points based on question difficulty.
- Maintain total scores.
- Track successfully solved questions.

### 6. Progress Tracking
- Monitor completed questions.
- Display topic-wise performance.
- Show quiz scores and learning statistics.
- Visualize progress through charts.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| JavaScript | Application logic |
| HTML5 & CSS3 | Structure and styling |
| Node.js | Backend runtime |
| Express.js | REST API development |
| PostgreSQL | Database management |
| Prisma ORM | Database operations |
| Monaco Editor | SQL code editor |
| JWT | User authentication |
| bcrypt | Password hashing |
| Recharts | Progress visualization |
| Git & GitHub | Version control |

## 🏗️ System Architecture

The application follows a client-server architecture.

1. **Frontend:** React provides the user interface and SQL editor.
2. **Backend:** Node.js and Express handle authentication, query execution, evaluation, and scoring.
3. **Database:** PostgreSQL stores user information, questions, submissions, scores, and practice datasets.
4. **Query Evaluation:** The backend executes student queries in a separate, restricted practice database and compares the output with expected results.

## 🔄 Application Workflow

1. User registers or logs into QueryCraft.
2. User selects an SQL topic.
3. The platform displays a question and sample database information.
4. User writes an SQL query in the editor.
5. The query is submitted to the backend.
6. The backend executes the query in the practice database.
7. The result is compared with the expected output.
8. The platform displays feedback and awards points for correct answers.
9. Student progress is updated in the dashboard.

## 📂 Project Structure

```text
QueryCraft/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── assets/
│       ├── services/
│       ├── context/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   ├── services/
│   ├── prisma/
│   └── server.js
│
├── README.md
└── .gitignore
```

## 🚀 Installation and Setup

### Prerequisites

- Node.js and npm
- PostgreSQL
- VS Code
- Git

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd QueryCraft
```

### Step 2: Setup Frontend

```bash
cd client
npm install
npm run dev
```

### Step 3: Setup Backend

Open another terminal:

```bash
cd server
npm install
npm run dev
```

### Step 4: Configure Environment Variables

Create a `.env` file inside the server directory.

```env
PORT=5000
DATABASE_URL="postgresql://username:password@localhost:5432/querycraft"
JWT_SECRET=your_secret_key
```

Use your actual PostgreSQL credentials. Keep `.env` private and never commit secrets to GitHub.

### Step 5: Database Setup

Configure Prisma and run migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

The separate practice database must also be configured before enabling SQL query execution.

## 🔐 Security Considerations

- Passwords are stored using secure hashing.
- Authentication is handled using JWT.
- User queries are executed against a separate practice database.
- Restrict query permissions and allowed SQL operations.
- Apply query timeouts and result limits.
- Never expose database credentials to the frontend.
- Protect application data from unauthorized access.

## 🔮 Future Enhancements

- AI-powered SQL query explanations.
- SQL hints for difficult questions.
- Leaderboard and student rankings.
- Daily SQL challenges.
- Additional SQL practice datasets.
- Certificates for completed learning modules.
- Advanced query performance analysis.

## 🎓 Project Information

**Project Name:** QueryCraft  
**Project Type:** Full-Stack Web Application  
**Domain:** Web Development and Database Management  
**Target Audience:** Students, beginners, and SQL learners  
**Development Level:** Beginner to Intermediate (with phased implementation)

## 👩‍💻 Developed By

**Project:** QueryCraft – SQL Query Learning and Practice Platform

---

*Learn SQL. Practice Queries. Track Your Progress.*
