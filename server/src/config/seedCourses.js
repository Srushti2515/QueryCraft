import pool from './db.js';
import { sampleDatabaseTables, sampleTableSets, sqlCourses, sqlLessons } from './courseCatalogData.js';

const parseLessonContent = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
};

const getCourseMetadata = (course) => {
  const tableNames = sampleTableSets[course.sampleTableSet] || [];
  return {
    shortIntroduction: course.shortIntroduction,
    topicsCovered: course.topics,
    prerequisites: course.prerequisites,
    learningOutcomes: course.learningOutcomes,
    recommended: Boolean(course.recommended),
    sampleTables: tableNames.map((name) => sampleDatabaseTables[name]).filter(Boolean),
  };
};

const getLessonContent = (lesson) => JSON.stringify({
  id: lesson.id,
  isTutorial: lesson.isTutorial === true,
  tutorialCourseTitle: lesson.tutorialCourseTitle || null,
  category: lesson.category,
  difficulty: lesson.difficulty,
  duration: lesson.duration,
  durationMinutes: lesson.durationMinutes,
  module: lesson.module || lesson.category,
  description: lesson.description,
  introduction: lesson.introduction,
  explanation: lesson.explanation,
  conceptDiagram: lesson.conceptDiagram || '',
  topics: lesson.topics || [],
  sampleTableNames: lesson.sampleTableNames || [],
  syntax: lesson.syntax,
  examples: lesson.examples || [],
  commonMistakes: lesson.commonMistakes || [],
  realWorldUseCase: lesson.realWorldUseCase || '',
  practiceExercises: lesson.practiceExercises || [],
  tip: lesson.tip || '',
});

const seedCourses = async () => {
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(
      `ALTER TABLE courses
       ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::JSONB`
    );

    for (const course of sqlCourses) {
      const metadata = getCourseMetadata(course);
      const candidateTitles = [course.title, ...(course.legacyTitles || [])];
      const existingResult = await client.query(
        `SELECT id FROM courses
         WHERE title = ANY($1::TEXT[])
         ORDER BY CASE WHEN title = $2 THEN 0 ELSE 1 END, id
         LIMIT 1 FOR UPDATE`,
        [candidateTitles, course.title]
      );
      let courseId = existingResult.rows[0]?.id;

      if (courseId) {
        await client.query(
          `UPDATE courses
           SET title = $2,
               description = $3,
               difficulty = $4,
               estimated_hours = $5,
               metadata = $6::JSONB,
               is_published = TRUE
           WHERE id = $1`,
          [courseId, course.title, course.description, course.level, course.estimatedHours, JSON.stringify(metadata)]
        );
      } else {
        const inserted = await client.query(
          `INSERT INTO courses (title, description, difficulty, estimated_hours, metadata, is_published)
           VALUES ($1, $2, $3, $4, $5::JSONB, TRUE)
           RETURNING id`,
          [course.title, course.description, course.level, course.estimatedHours, JSON.stringify(metadata)]
        );
        courseId = inserted.rows[0].id;
      }

      const existingLessonsResult = await client.query(
        `SELECT id, title, content, lesson_order
         FROM lessons
         WHERE course_id = $1
         ORDER BY lesson_order`,
        [courseId]
      );
      const desiredLessonIds = new Set(course.lessonIds);
      const catalogLessonIds = new Set(sqlLessons.map((lesson) => lesson.id));
      const existingLessons = [];
      const alreadyKept = new Set();

      for (const row of existingLessonsResult.rows) {
        const stored = parseLessonContent(row.content);
        const storedLessonId = stored.id || stored.slug;
        if (catalogLessonIds.has(storedLessonId)) {
          if (!desiredLessonIds.has(storedLessonId) || alreadyKept.has(storedLessonId)) {
            await client.query('DELETE FROM lessons WHERE id = $1', [row.id]);
            continue;
          }
          alreadyKept.add(storedLessonId);
        }
        existingLessons.push(row);
      }

      // Free existing order values before applying the target syllabus order.
      await client.query('UPDATE lessons SET lesson_order = -id WHERE course_id = $1', [courseId]);

      for (const [lessonIndex, lessonId] of course.lessonIds.entries()) {
        const lesson = sqlLessons.find((item) => item.id === lessonId);
        if (!lesson) throw new Error(`Missing lesson content for ${lessonId}.`);

        const existingLesson = existingLessons.find((row) => {
          const stored = parseLessonContent(row.content);
          return stored.id === lesson.id || stored.slug === lesson.id || row.title === lesson.title;
        });
        const content = getLessonContent(lesson);
        const durationMinutes = lesson.durationMinutes || Number.parseInt(lesson.duration, 10) || 15;

        if (existingLesson) {
          await client.query(
            `UPDATE lessons
             SET title = $2, content = $3, estimated_minutes = $4, lesson_order = $5
             WHERE id = $1`,
            [existingLesson.id, lesson.title, content, durationMinutes, lessonIndex + 1]
          );
        } else {
          await client.query(
            `INSERT INTO lessons (course_id, title, content, lesson_order, estimated_minutes)
             VALUES ($1, $2, $3, $4, $5)`,
            [courseId, lesson.title, content, lessonIndex + 1, durationMinutes]
          );
        }
      }

      const customLessons = existingLessons.filter((row) => {
        const stored = parseLessonContent(row.content);
        return !catalogLessonIds.has(stored.id || stored.slug);
      });
      for (const [customIndex, row] of customLessons.entries()) {
        await client.query(
          'UPDATE lessons SET lesson_order = $2 WHERE id = $1',
          [row.id, course.lessonIds.length + customIndex + 1]
        );
      }
    }

    const publishedTitles = sqlCourses.map((course) => course.title);
    await client.query(
      `UPDATE courses SET is_published = FALSE
       WHERE NOT (title = ANY($1::TEXT[]))`,
      [publishedTitles]
    );
    await client.query(
      `WITH duplicate_courses AS (
         SELECT id,
                ROW_NUMBER() OVER (PARTITION BY title ORDER BY id) AS row_number
         FROM courses
         WHERE is_published = TRUE
       )
       UPDATE courses c
       SET is_published = FALSE
       FROM duplicate_courses d
       WHERE c.id = d.id AND d.row_number > 1`
    );
    const publishedCount = await client.query(
      'SELECT COUNT(*)::INTEGER AS count FROM courses WHERE is_published = TRUE'
    );
    if (publishedCount.rows[0].count !== sqlCourses.length) {
      throw new Error(`Expected ${sqlCourses.length} published courses; found ${publishedCount.rows[0].count}.`);
    }

    await client.query('COMMIT');
    console.log(`Published exactly ${sqlCourses.length} SQL courses with ${sqlLessons.length} distinct lessons.`);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error('Course catalog seed failed:', error.code || error.message || 'DatabaseError');
    process.exitCode = 1;
  } finally {
    client?.release();
    await pool.end();
  }
};

await seedCourses();
