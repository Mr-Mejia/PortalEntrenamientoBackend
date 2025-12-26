const express = require('express');
const { getQuery, runQuery, allQuery } = require('../database/connection');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/admin/courses
 * Crear nuevo curso (solo admin)
 */
router.post('/courses', verifyAdmin, async (req, res) => {
  try {
    const { module_id, title, description, duration_hours, level, instructor } = req.body;

    if (!module_id || !title) {
      return res.status(400).json({
        success: false,
        message: 'module_id y title son requeridos'
      });
    }

    // Verificar que el módulo existe
    const module = await getQuery(
      'SELECT id FROM modules WHERE id = ?',
      [module_id]
    );

    if (!module) {
      return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    }

    const result = await runQuery(
      `INSERT INTO courses (module_id, title, description, duration_hours, level, instructor)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [module_id, title, description || null, duration_hours || 0, level || 'Principiante', instructor || 'Instructor']
    );

    res.status(201).json({
      success: true,
      message: 'Curso creado exitosamente',
      courseId: result.id
    });

  } catch (err) {
    console.error('Error creando curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * PUT /api/admin/courses/:courseId
 * Actualizar curso (solo admin)
 */
router.put('/courses/:courseId', verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, duration_hours, level, instructor } = req.body;

    // Verificar que el curso existe
    const course = await getQuery(
      'SELECT id FROM courses WHERE id = ?',
      [courseId]
    );

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no encontrado' });
    }

    await runQuery(
      `UPDATE courses 
       SET title = COALESCE(?, title),
           description = COALESCE(?, description),
           duration_hours = COALESCE(?, duration_hours),
           level = COALESCE(?, level),
           instructor = COALESCE(?, instructor),
           updated_at = datetime('now')
       WHERE id = ?`,
      [title, description, duration_hours, level, instructor, courseId]
    );

    res.json({
      success: true,
      message: 'Curso actualizado exitosamente'
    });

  } catch (err) {
    console.error('Error actualizando curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * DELETE /api/admin/courses/:courseId
 * Eliminar curso (solo admin)
 */
router.delete('/courses/:courseId', verifyAdmin, async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await getQuery(
      'SELECT id FROM courses WHERE id = ?',
      [courseId]
    );

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no encontrado' });
    }

    await runQuery('DELETE FROM courses WHERE id = ?', [courseId]);

    res.json({
      success: true,
      message: 'Curso eliminado exitosamente'
    });

  } catch (err) {
    console.error('Error eliminando curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/admin/users
 * Listar todos los usuarios (solo admin)
 */
router.get('/users', verifyAdmin, async (req, res) => {
  try {
    const users = await allQuery(
      'SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC'
    );

    res.json({ success: true, data: users });

  } catch (err) {
    console.error('Error listando usuarios:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/admin/stats
 * Estadísticas generales (solo admin)
 */
router.get('/stats', verifyAdmin, async (req, res) => {
  try {
    const stats = {
      totalUsers: await getQuery('SELECT COUNT(*) as count FROM users'),
      totalCourses: await getQuery('SELECT COUNT(*) as count FROM courses'),
      totalModules: await getQuery('SELECT COUNT(*) as count FROM modules'),
      coursesCompleted: await getQuery(
        'SELECT COUNT(*) as count FROM user_progress WHERE status = "completed"'
      )
    };

    res.json({
      success: true,
      data: {
        totalUsers: stats.totalUsers?.count || 0,
        totalCourses: stats.totalCourses?.count || 0,
        totalModules: stats.totalModules?.count || 0,
        coursesCompleted: stats.coursesCompleted?.count || 0
      }
    });

  } catch (err) {
    console.error('Error obteniendo estadísticas:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

module.exports = router;