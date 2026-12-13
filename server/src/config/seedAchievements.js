import pool from './db.js';

const achievementCatalog = [
  {
    title: 'First SQL Question Solved',
    description: 'Pass every required test case for your first SQL practice question.',
    icon: 'check-circle',
    xpReward: 10,
    requirementType: 'questions_solved',
    requirementValue: 1,
  },
  {
    title: '5 Questions Solved',
    description: 'Solve five different SQL practice questions.',
    icon: 'target',
    xpReward: 20,
    requirementType: 'questions_solved',
    requirementValue: 5,
  },
  {
    title: '10 Questions Solved',
    description: 'Solve ten different SQL practice questions.',
    icon: 'award',
    xpReward: 35,
    requirementType: 'questions_solved',
    requirementValue: 10,
  },
  {
    title: '25 Questions Solved',
    description: 'Solve twenty-five different SQL practice questions.',
    icon: 'medal',
    xpReward: 60,
    requirementType: 'questions_solved',
    requirementValue: 25,
  },
  {
    title: '50 Questions Solved',
    description: 'Solve all fifty SQL practice questions.',
    icon: 'trophy',
    xpReward: 100,
    requirementType: 'questions_solved',
    requirementValue: 50,
  },
  {
    title: 'First Course Joined',
    description: 'Enroll in your first SQL course.',
    icon: 'book-open',
    xpReward: 10,
    requirementType: 'courses_joined',
    requirementValue: 1,
  },
  {
    title: 'First Course Completed',
    description: 'Complete every lesson in a SQL course you joined.',
    icon: 'graduation-cap',
    xpReward: 30,
    requirementType: 'courses_completed',
    requirementValue: 1,
  },
  {
    title: '3-Day Learning Streak',
    description: 'Record learning activity on three consecutive days.',
    icon: 'flame',
    xpReward: 20,
    requirementType: 'learning_streak',
    requirementValue: 3,
  },
  {
    title: '7-Day Learning Streak',
    description: 'Record learning activity on seven consecutive days.',
    icon: 'flame',
    xpReward: 50,
    requirementType: 'learning_streak',
    requirementValue: 7,
  },
];

let client;
try {
  client = await pool.connect();
  await client.query('BEGIN');
  for (const achievement of achievementCatalog) {
    await client.query(
      `INSERT INTO achievements (
         title, description, icon, xp_reward, requirement_type, requirement_value
       ) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (title) DO UPDATE SET
         description = EXCLUDED.description,
         icon = EXCLUDED.icon,
         xp_reward = EXCLUDED.xp_reward,
         requirement_type = EXCLUDED.requirement_type,
         requirement_value = EXCLUDED.requirement_value`,
      [
        achievement.title,
        achievement.description,
        achievement.icon,
        achievement.xpReward,
        achievement.requirementType,
        achievement.requirementValue,
      ]
    );
  }
  await client.query('COMMIT');
  console.log(`Seeded ${achievementCatalog.length} achievement milestones.`);
} catch (error) {
  if (client) await client.query('ROLLBACK').catch(() => {});
  console.error('Achievement seed failed:', error.code || 'DatabaseError');
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
