const express = require('express');
const { allQuery, getQuery } = require('../database/connection');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/courses/modules
 * Obtener todos los módulos
 */
router.get('/modules', async (req, res) => {
  try {
    const modules = await allQuery('SELECT id, name, description, icon FROM modules ORDER BY id');
    
    res.json({
      success: true,
      data: modules
    });

  } catch (err) {
    console.error('Error obteniendo módulos:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/courses/module/:moduleId
 * Obtener cursos por módulo
 */
router.get('/module/:moduleId', async (req, res) => {
  try {
    const { moduleId } = req.params;

    // Verificar que el módulo existe
    const module = await getQuery(
      'SELECT id, name FROM modules WHERE id = ?',
      [moduleId]
    );

    if (!module) {
      return res.status(404).json({ success: false, message: 'Módulo no encontrado' });
    }

    const courses = await allQuery(
      `SELECT id, module_id, title, description, duration_hours, level, instructor 
       FROM courses 
       WHERE module_id = ? 
       ORDER BY id`,
      [moduleId]
    );

    res.json({
      success: true,
      module,
      courses
    });

  } catch (err) {
    console.error('Error obteniendo cursos:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/courses/all
 * Obtener todos los cursos con módulo asociado
 */
router.get('/all', async (req, res) => {
  try {
    const courses = await allQuery(`
      SELECT 
        c.id, 
        c.title, 
        c.description, 
        c.duration_hours, 
        c.level, 
        c.instructor,
        m.id as module_id,
        m.name as module_name,
        m.icon as module_icon
      FROM courses c
      JOIN modules m ON c.module_id = m.id
      ORDER BY m.id, c.id
    `);

    res.json({
      success: true,
      data: courses
    });

  } catch (err) {
    console.error('Error obteniendo cursos:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

/**
 * GET /api/courses/:courseId
 * Obtener detalles de un curso específico
 */
router.get('/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;

    const course = await getQuery(`
      SELECT 
        c.*,
        m.name as module_name,
        m.icon as module_icon
      FROM courses c
      JOIN modules m ON c.module_id = m.id
      WHERE c.id = ?
    `, [courseId]);

    if (!course) {
      return res.status(404).json({ success: false, message: 'Curso no encontrado' });
    }

    res.json({ success: true, course });

  } catch (err) {
    console.error('Error obteniendo curso:', err);
    res.status(500).json({ success: false, message: 'Error en el servidor' });
  }
});

module.exports = router;
