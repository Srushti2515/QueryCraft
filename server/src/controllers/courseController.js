import pool from '../config/db.js';

const parseCourseId = (value) => {
  const courseId = Number(value);
  return Number.isSafeInteger(courseId) && courseId > 0 ? courseId : null;
};

const courseSelect = `
  c.id,
  c.title,
  c.description,
  c.difficulty,
  c.estimated_hours AS "estimatedHours",
  c.metadata`;

const courseSummarySelect = `
  c.id,
  c.title,
  c.description,
  c.difficulty,
  c.estimated_hours AS "estimatedHours",
  (c.metadata - 'sampleTables') AS metadata`;

const parseLessonContent = (content) => {
  if (typeof content !== 'string') return {};
  try {
    const parsed = JSON.parse(content);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : { explanation: content };
  } catch {
    return { explanation: content };
  }
};

const mapLesson = (row) => {
  const content = parseLessonContent(row.content);
  return {
    ...content,
    slug: content.id || content.slug || null,
    id: row.id,
    lessonOrder: row.lesson_order,
    durationMinutes: row.estimated_minutes,
  };
};

const mapLessonOverview = (row) => {
  const content = parseLessonContent(row.content);
  return {
    id: row.id,
    title: row.title,
    lessonOrder: row.lesson_order,
    durationMinutes: row.estimated_minutes,
    module: content.module || content.category || 'Course Lessons',
    topics: content.topics || [],
    description: content.description || '',
  };
};

export const listCourses = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${courseSummarySelect},
              COUNT(l.id)::INTEGER AS "lessonCount",
              EXISTS (
                SELECT 1 FROM course_enrollments e
                WHERE e.course_id = c.id AND e.user_id = $1
              ) AS "isEnrolled",
              EXISTS (
                SELECT 1 FROM course_enrollments e
                WHERE e.course_id = c.id AND e.user_id = $1
                  AND e.completed_at IS NOT NULL
              ) AS "isCompleted"
       FROM courses c
       LEFT JOIN lessons l ON l.course_id = c.id
       WHERE c.is_published = TRUE
       GROUP BY c.id
       ORDER BY c.id`,
      [req.userId]
    );

    return res.status(200).json({ success: true, courses: result.rows });
  } catch (error) {
    console.error('Course catalog error:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to load SQL courses.' });
  }
};

export const getCourseDetails = async (req, res) => {
  const courseId = parseCourseId(req.params.id);
  if (!courseId) {
    return res.status(400).json({ success: false, message: 'Invalid course ID.' });
  }
  const wantsLearningContent = req.query.mode === 'learn';

  try {
    const courseResult = await pool.query(
      `SELECT ${courseSelect},
              EXISTS (
                SELECT 1 FROM course_enrollments e
                WHERE e.course_id = c.id AND e.user_id = $2
              ) AS "isEnrolled",
              EXISTS (
                SELECT 1 FROM course_enrollments e
                WHERE e.course_id = c.id AND e.user_id = $2
                  AND e.completed_at IS NOT NULL
              ) AS "isCompleted"
       FROM courses c
       WHERE c.id = $1 AND c.is_published = TRUE`,
      [courseId, req.userId]
    );
    if (!courseResult.rows.length) {
      return res.status(404).json({ success: false, message: 'This course is not available.' });
    }
    const course = courseResult.rows[0];
    if (wantsLearningContent && !course.isEnrolled) {
      return res.status(403).json({ success: false, message: 'Join this course to access its lessons.' });
    }

    const lessonsResult = await pool.query(
      `SELECT id, title, content, lesson_order, estimated_minutes
       FROM lessons
       WHERE course_id = $1
       ORDER BY lesson_order`,
      [courseId]
    );
    course.lessonCount = lessonsResult.rows.length;
    if (wantsLearningContent) {
      course.lessons = lessonsResult.rows.map(mapLesson);
    } else {
      delete course.metadata.sampleTables;
      course.lessons = lessonsResult.rows.map(mapLessonOverview);
    }

    return res.status(200).json({ success: true, course });
  } catch (error) {
    console.error('Course detail error:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to load this course.' });
  }
};

export const listEnrolledCourses = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${courseSummarySelect},
              COUNT(l.id)::INTEGER AS "lessonCount",
              e.enrolled_at AS "enrolledAt",
              e.completed_at AS "completedAt",
              TRUE AS "isEnrolled"
       FROM course_enrollments e
       JOIN courses c ON c.id = e.course_id
       LEFT JOIN lessons l ON l.course_id = c.id
       WHERE e.user_id = $1 AND c.is_published = TRUE
       GROUP BY e.id, c.id
       ORDER BY e.enrolled_at DESC`,
      [req.userId]
    );

    return res.status(200).json({ success: true, courses: result.rows });
  } catch (error) {
    console.error('Enrolled course list error:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to load your enrolled courses.' });
  }
};

export const enrollInCourse = async (req, res) => {
  const courseId = parseCourseId(req.params.id);
  if (!courseId) {
    return res.status(400).json({ success: false, message: 'Invalid course ID.' });
  }

  try {
    const courseResult = await pool.query(
      'SELECT id FROM courses WHERE id = $1 AND is_published = TRUE',
      [courseId]
    );
    if (!courseResult.rows.length) {
      return res.status(404).json({ success: false, message: 'This course is not available.' });
    }

    const enrollmentResult = await pool.query(
      `INSERT INTO course_enrollments (user_id, course_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, course_id) DO NOTHING
       RETURNING enrolled_at AS "enrolledAt"`,
      [req.userId, courseId]
    );

    let enrolledAt = enrollmentResult.rows[0]?.enrolledAt;
    const alreadyEnrolled = enrollmentResult.rows.length === 0;
    if (alreadyEnrolled) {
      const existingResult = await pool.query(
        `SELECT enrolled_at AS "enrolledAt"
         FROM course_enrollments
         WHERE user_id = $1 AND course_id = $2`,
        [req.userId, courseId]
      );
      enrolledAt = existingResult.rows[0]?.enrolledAt;
    }

    return res.status(alreadyEnrolled ? 200 : 201).json({
      success: true,
      enrolled: true,
      alreadyEnrolled,
      enrolledAt,
      message: alreadyEnrolled ? 'You are already enrolled in this course.' : 'You have joined the course.',
    });
  } catch (error) {
    console.error('Course enrollment error:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to join this course.' });
  }
};

export const listTutorials = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT l.id, l.title, l.content, l.lesson_order, l.estimated_minutes,
              c.id AS "courseId", c.title AS "courseTitle",
              c.difficulty, c.metadata
       FROM lessons l
       JOIN courses c ON c.id = l.course_id
       WHERE c.is_published = TRUE
       ORDER BY c.id, l.lesson_order`,
      []
    );

    const tutorialsByTopic = new Map();
    for (const row of result.rows) {
      const lesson = mapLesson(row);
      if (!lesson.isTutorial) continue;
      const courseTables = row.metadata?.sampleTables || [];
      const lessonTableNames = lesson.sampleTableNames || [];
      const tutorial = {
        ...lesson,
        courseId: row.courseId,
        courseTitle: lesson.tutorialCourseTitle || row.courseTitle,
        difficulty: row.difficulty,
        category: lesson.category || lesson.module || row.courseTitle,
        sampleTables: lessonTableNames.length
          ? courseTables.filter((table) => lessonTableNames.includes(table.name))
          : courseTables,
      };
      const topicKey = lesson.slug || lesson.title;
      if (!tutorialsByTopic.has(topicKey)) tutorialsByTopic.set(topicKey, tutorial);
    }
    const tutorials = [...tutorialsByTopic.values()];

    return res.status(200).json({ success: true, tutorials });
  } catch (error) {
    console.error('SQL tutorials error:', error.code || 'DatabaseError');
    return res.status(500).json({ success: false, message: 'Unable to load SQL tutorials.' });
  }
};
