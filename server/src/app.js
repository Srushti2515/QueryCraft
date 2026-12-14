
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import sqlRoutes from './routes/sqlRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js'
import questionRoutes from './routes/questionRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import tutorialRoutes from './routes/tutorialRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import userPreferencesRoutes from './routes/userPreferencesRoutes.js';

import pool from './config/db.js';
import authRoutes from './routes/authRoutes.js';

const app = express();

// 1. Security middleware
app.use(helmet());



// 2. CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://query-craft-omega.vercel.app'
];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));


// 3. Parse incoming JSON requests
app.use(express.json());

// 4. Parse URL-encoded requests
app.use(express.urlencoded({ extended: true }));

// 5. HTTP request logging
app.use(morgan('dev'));

// 6. Welcome route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to QueryCraft API',
  });
});

// 7. Backend health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'QueryCraft backend is running successfully!',
    timestamp: new Date().toISOString(),
  });
});

// 8. Database health check
app.get('/api/health/db', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT NOW() AS current_time, current_database() AS database_name'
    );

    res.status(200).json({
      success: true,
      message: 'PostgreSQL connected successfully!',
      database: result.rows[0].database_name,
      time: result.rows[0].current_time,
    });
  } catch (error) {
    console.error('Database connection failed:', error.message);

    res.status(500).json({
      success: false,
      message: 'Database connection failed',
    });
  }
});

// 9. Authentication routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/questions', questionRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/tutorials', tutorialRoutes);
app.use('/api/sql', sqlRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/preferences', userPreferencesRoutes);

export default app;
