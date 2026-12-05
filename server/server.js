
import dotenv from 'dotenv';

dotenv.config();

const { default: app } = await import('./src/app.js');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`QueryCraft server running at http://localhost:${PORT}`);
});

