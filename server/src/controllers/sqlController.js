
import { executePracticeQuery } from '../services/sqlEvaluationService.js';

export const runSQLQuery = async (req, res) => {
  try {
    const { query } = req.body;

    const result = await executePracticeQuery(query);

    return res.status(200).json({
      success: true,
      message: 'Query executed successfully.',
      data: result,
    });
  } catch (error) {
    console.error('SQL execution error:', error.message);

    return res.status(400).json({
      success: false,
      message: error.message || 'Unable to execute SQL query.',
    });
  }
};
