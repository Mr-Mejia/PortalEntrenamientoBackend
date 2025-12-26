const { runQuery, getDatabase } = require('./connection');

async function initializeDatabase() {
  try {
    // Tabla de usuarios
    await runQuery(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de módulos
    await runQuery(`
      CREATE TABLE IF NOT EXISTS modules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        icon TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de cursos
    await runQuery(`
      CREATE TABLE IF NOT EXISTS courses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        module_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        duration_hours REAL,
        level TEXT,
        instructor TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (module_id) REFERENCES modules(id)
      )
    `);

    // Tabla de progreso
    await runQuery(`
      CREATE TABLE IF NOT EXISTS user_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        course_id INTEGER NOT NULL,
        status TEXT DEFAULT 'not_started',
        completion_percentage INTEGER DEFAULT 0,
        started_at DATETIME,
        completed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, course_id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (course_id) REFERENCES courses(id)
      )
    `);

    // Tabla de insignias
    await runQuery(`
      CREATE TABLE IF NOT EXISTS badges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        course_id INTEGER NOT NULL,
        badge_name TEXT NOT NULL,
        badge_icon TEXT,
        earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, course_id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (course_id) REFERENCES courses(id)
      )
    `);

    console.log('✅ Base de datos inicializada correctamente');

    // Insertar datos de prueba
    await seedDatabase();

  } catch (err) {
    console.error('Error inicializando BD:', err);
  }
}

async function seedDatabase() {
  try {
    // Verificar si ya existen módulos
    const modulesCount = await require('./connection').allQuery('SELECT COUNT(*) as count FROM modules');
    
    if (modulesCount[0]?.count > 0) {
      console.log('Base de datos ya contiene datos');
      return;
    }

    const bcrypt = require('bcryptjs');

    // Insertar usuario demo
    const passwordHash = bcrypt.hashSync('demo123', 10);
    await runQuery(
      `INSERT INTO users (username, email, password_hash, role) 
       VALUES (?, ?, ?, ?)`,
      ['demo_user', 'demo@training.com', passwordHash, 'user']
    );

    // Usuario admin
    const adminHash = bcrypt.hashSync('admin123', 10);
    await runQuery(
      `INSERT INTO users (username, email, password_hash, role) 
       VALUES (?, ?, ?, ?)`,
      ['admin', 'admin@training.com', adminHash, 'admin']
    );

    // Insertar módulos
    const modules = [
      { name: 'Fullstack', description: 'Desarrollo web completo', icon: '🖥️' },
      { name: 'APIs e Integraciones', description: 'Integración de servicios', icon: '🔗' },
      { name: 'Cloud', description: 'Infraestructura en la nube', icon: '☁️' },
      { name: 'Data Engineer', description: 'Ingeniería de datos', icon: '📊' }
    ];

    let moduleIds = [];
    for (const module of modules) {
      const result = await runQuery(
        `INSERT INTO modules (name, description, icon) VALUES (?, ?, ?)`,
        [module.name, module.description, module.icon]
      );
      moduleIds.push(result.id);
    }

    // Insertar cursos por módulo
    const courses = [
      // Fullstack
      { moduleIdx: 0, title: 'Angular Avanzado', description: 'Componentes, servicios y RxJS', duration: 40, level: 'Intermedio', instructor: 'Juan Pérez' },
      { moduleIdx: 0, title: 'Node.js y Express', description: 'Backend con JavaScript', duration: 35, level: 'Intermedio', instructor: 'María López' },
      
      // APIs
      { moduleIdx: 1, title: 'REST APIs', description: 'Diseño de APIs RESTful', duration: 30, level: 'Intermedio', instructor: 'Carlos Ruiz' },
      { moduleIdx: 1, title: 'GraphQL Básico', description: 'Introducción a GraphQL', duration: 25, level: 'Principiante', instructor: 'Ana García' },
      
      // Cloud
      { moduleIdx: 2, title: 'AWS Fundamentals', description: 'Servicios básicos de AWS', duration: 45, level: 'Intermedio', instructor: 'Diego Torres' },
      { moduleIdx: 2, title: 'Docker y Kubernetes', description: 'Containerización y orquestación', duration: 50, level: 'Avanzado', instructor: 'Sofia Martínez' },
      
      // Data Engineer
      { moduleIdx: 3, title: 'SQL Avanzado', description: 'Queries complejas y optimización', duration: 40, level: 'Intermedio', instructor: 'Roberto Silva' },
      { moduleIdx: 3, title: 'ETL con Python', description: 'Pipelines de datos', duration: 50, level: 'Avanzado', instructor: 'Valentina Rodríguez' }
    ];

    for (const course of courses) {
      await runQuery(
        `INSERT INTO courses (module_id, title, description, duration_hours, level, instructor) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [moduleIds[course.moduleIdx], course.title, course.description, course.duration, course.level, course.instructor]
      );
    }

    console.log('✅ Datos de prueba insertados exitosamente');

  } catch (err) {
    console.error('Error en seedDatabase:', err);
  }
}

module.exports = { initializeDatabase };
