const express = require('express');
const { getQuery, runQuery, allQuery } = require('../database/connection');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/progress/user
 * Obtener progreso del usuario autenticado
 */
router.get('/user', verifyToken, async (req, res) => {
  try {
    const progress = await allQuery(`
      SELECT 
        up.id,
        up.course_id,
        up.status,
        up.completion_percentage,
        up.started_at,
        up.completed_at,
        c.title,
        c.module_id,
        m.name as module_name
      FROM user_progress up
      JOIN courses c ON up.course_id = c.id
      JOIN modules m ON c.module_id = m.id
      WHERE up.user_id = ?
      ORDER BY up.updated_at DESC
    `, [req.user.id]);

    res.json({ success: true, data: progress });

  } catch (err) {
    console.error('Error obteniendo progreso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * POST /api/progress/course/:courseId/start
 * Marcar curso como iniciado
 */
router.post('/course/:courseId/start', verifyToken, async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    // Verificar que el curso existe
    const course = await getQuery(
      'SELECT id FROM courses WHERE id = ?',
      [courseId]
    );

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no encontrado' });
    }

    // Verificar si ya existe progreso
    let progress = await getQuery(
      'SELECT id FROM user_progress WHERE user_id = ? AND course_id = ?',
      [userId, courseId]
    );

    if (!progress) {
      // Crear nuevo registro
      await runQuery(
        `INSERT INTO user_progress (user_id, course_id, status, started_at, completion_percentage) 
         VALUES (?, ?, ?, datetime('now'), ?)`,
        [userId, courseId, 'in_progress', 0]
      );
    } else {
      // Actualizar estado si estaba no iniciado
      await runQuery(
        `UPDATE user_progress 
         SET status = 'in_progress', started_at = COALESCE(started_at, datetime('now'))
         WHERE user_id = ? AND course_id = ?`,
        [userId, courseId]
      );
    }

    res.json({
      success: true,
      message: 'Curso marcado como iniciado'
    });

  } catch (err) {
    console.error('Error iniciando curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * POST /api/progress/course/:courseId/complete
 * Marcar curso como completado
 */
router.post('/course/:courseId/complete', verifyToken, async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    // Verificar que el curso existe
    const course = await getQuery(
      'SELECT id FROM courses WHERE id = ?',
      [courseId]
    );

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no encontrado' });
    }

    // Actualizar progreso a completado
    await runQuery(
      `UPDATE user_progress 
       SET status = 'completed', completion_percentage = 100, completed_at = datetime('now'), updated_at = datetime('now')
       WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );

    // Crear insignia
    await runQuery(
      `INSERT OR IGNORE INTO badges (user_id, course_id, badge_name, badge_icon, earned_at)
       VALUES (?, ?, ?, ?, datetime('now'))`,
      [userId, courseId, `Completaste ${course.title}`, '🏅', courseId]
    );

    res.json({
      success: true,
      message: 'Curso marcado como completado y insignia otorgada'
    });

  } catch (err) {
    console.error('Error completando curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/progress/badges
 * Obtener insignias del usuario
 */
router.get('/badges', verifyToken, async (req, res) => {
  try {
    const badges = await allQuery(`
      SELECT 
        b.id,
        b.badge_name,
        b.badge_icon,
        b.earned_at,
        c.title as course_title
      FROM badges b
      JOIN courses c ON b.course_id = c.id
      WHERE b.user_id = ?
      ORDER BY b.earned_at DESC
    `, [req.user.id]);

    res.json({
      success: true,
      data: badges,
      total: badges.length
    });

  } catch (err) {
    console.error('Error obteniendo insignias:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/progress/stats
 * Obtener estadísticas del usuario
 */
router.get('/stats', verifyToken, async (req, res) => {
  try {
    const stats = await getQuery(`
      SELECT 
        COUNT(DISTINCT course_id) as total_courses_started,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as courses_completed,
        AVG(completion_percentage) as avg_completion
      FROM user_progress
      WHERE user_id = ?
    `, [req.user.id]);

    const badges = await getQuery(
      'SELECT COUNT(*) as total_badges FROM badges WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        coursesStarted: stats?.total_courses_started || 0,
        coursesCompleted: stats?.courses_completed || 0,
        averageCompletion: Math.round(stats?.avg_completion || 0),
        badgesEarned: badges?.total_badges || 0
      }
    });

  } catch (err) {
    console.error('Error obteniendo estadísticas:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

module.exports = router;
