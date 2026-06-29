const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const path = require('path');
const app = express();
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const fs = require('fs');

// 01 - Pool da Conexão com o Banco de Dados
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// ============================================
// 02 - Cores 
// ============================================

const cores = {
  reset: '\x1b[0m',
  verde: '\x1b[32m',
  vermelho: '\x1b[31m',
  amarelo: '\x1b[33m',
  azul: '\x1b[34m',
  ciano: '\x1b[36m'
};

// ============================================
// 03 - Redefinição de senha
// ============================================

const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendResetPasswordEmail(email, resetLink, userName) {
  try {
    const mailOptions = {
      from: `"Sistema de Agendamento de Ambientes Escolares" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Redefinição de Senha - Sistema de Agendamento de Ambientes Escolares',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
            .header { background: linear-gradient(135deg, #0052d4, #4364f7); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { padding: 30px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #0052d4; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; border-top: 1px solid #ddd; }
            .warning { color: #DC143C; font-size: 12px; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>Sistema de Agendamento de Ambientes Escolares</h2>
            </div>
            <div class="content">
              <h3>Olá, ${userName}!</h3>
              <p>Recebemos uma solicitação para redefinir a senha da sua conta.</p>
              <p>Clique no botão abaixo para criar uma nova senha:</p>
              <div style="text-align: center;">
                <a href="${resetLink}" class="button" style="color: white;">Redefinir Senha</a>
              </div>
              <p>Se o botão não funcionar, copie e cole o link abaixo no seu navegador:</p>
              <p style="background-color: #f4f4f4; padding: 10px; word-break: break-all;">${resetLink}</p>
              <p class="warning">Este link é válido por apenas 1 hora e só pode ser usado uma vez.</p>
              <p>Se você não solicitou essa redefinição, ignore este e-mail.</p>
            </div>
            <div class="footer">
              <p>Sistema de Agendamento de Ambientes Escolares - Organize salas, agendamentos e recursos</p>
              <p>Este é um e-mail automático, por favor não responda.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        Redefinição de Senha - Sistema de Agendamento de Ambientes Escolares
        
        Olá, ${userName}!
        
        Recebemos uma solicitação para redefinir a senha da sua conta.
        
        Clique no link abaixo para criar uma nova senha:
        ${resetLink}
        
        Este link é válido por apenas 1 hora e só pode ser usado uma vez.
        
        Se você não solicitou essa redefinição, ignore este e-mail.
        
        ---
        Sistema de Agendamento de Ambientes Escolares
      `
    };

    const info = await emailTransporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    return false;
  }
}

// ============================================
// 04 - CONFIGURAÇÕES GLOBAIS (CORS, JSON, COOKIES) - ALTERADO AQUI
// ============================================

// ✅ ALTERAÇÃO 1: Adicionei seu IP nas origens permitidas
// Se o .env não estiver configurado, usa o IP como fallback
let allowedOrigins = [];

if (process.env.CORS_ORIGINS) {
  allowedOrigins = process.env.CORS_ORIGINS.split(',');
} else {
  // Fallback com seu IP
  allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:8100',
    'http://localhost:4200',
    'http://192.168.18.164:3000',
    'http://192.168.18.164:8100',
    'http://192.168.18.164:4200',
    'capacitor://localhost',
    'ionic://localhost'
  ];
}

app.use(cors({
  origin: function (origin, callback) {
    // Permite requisições sem origin (mobile)
    if (!origin) return callback(null, true);

    // Verifica se a origem é permitida
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log(`❌ CORS bloqueado para: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));

app.use(express.json());
app.use(cookieParser());

// ============================================
// 05 - TABELAS PERMITIDAS E CHAVES PRIMÁRIAS
// ============================================

const allowedTables = [
  'funcionarios',
  'salas',
  'disponibilidades',
  'reservas',
  'recursos',
  'permissoes',
  'perfis',
  'funcionario_perfil',
  'perfil_permissao',
  'status',
  'sala_recurso',
  'logs',
  'turmas'
];

const primaryKeys = {
  'funcionarios': 'id',
  'salas': 'id',
  'disponibilidades': 'id',
  'reservas': 'id',
  'recursos': 'id',
  'permissoes': 'perfil',
  'perfis': 'id',
  'funcionario_perfil': ['funcionarioId', 'perfilId'],
  'perfil_permissao': ['perfilId', 'permissaoId'],
  'status': 'id',
  'sala_recurso': ['salaId', 'recursoId'],
  'logs': 'id'
};

const requiredFields = {
  'funcionarios': ['nome', 'email', 'password'],
  'salas': ['nome', 'capacidade'],
  'reservas': ['salaId', 'data', 'horario', 'usuarioId'],
  'recursos': ['nome'],
  'turmas': ['nome', 'curso', 'periodo', 'ano']
};

// ============================================
// 06 - FUNÇÕES AUXILIARES
// ============================================

function getPrimaryKey(table) {
  const pk = primaryKeys[table];
  if (!pk) return 'id';
  return pk;
}

function isCompositeKey(table) {
  return Array.isArray(primaryKeys[table]);
}

function validateTable(table) {
  if (!allowedTables.includes(table)) {
    throw new Error('Tabela inválida');
  }
}

function validateRequiredFields(table, data) {
  const required = requiredFields[table];
  if (!required) return null;

  const missing = required.filter(field => !data[field]);
  if (missing.length > 0) {
    return `Campos obrigatórios faltando: ${missing.join(', ')}`;
  }
  return null;
}

function formatDateToMySQL(date) {
  if (!date) return null;
  const d = new Date(date);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

// ============================================
// 07 - INICIALIZAÇÃO DO BANCO DE DADOS
// ============================================

async function initDatabase() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: parseInt(process.env.DB_PORT),
      multipleStatements: true
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    await connection.query(`USE ${process.env.DB_NAME}`);

    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf8');
      const queries = sql.split(';').filter(q => q.trim());
      for (const query of queries) {
        if (query.trim()) {
          try {
            await connection.query(query);
          } catch (err) {
            console.warn(`${cores.amarelo}[DB] Aviso: ${err.message}${cores.reset}`);
          }
        }
      }
    } else {
      console.error(`${cores.vermelho}[DB] Nao foi encontrado um arquivo SQL${cores.reset}`);
    }

  } catch (error) {
    console.error(`${cores.vermelho}[DB] Erro ao inicializar: ${error.message}${cores.reset}`);
    throw error;
  } finally {
    if (connection) await connection.end();
  }
}

// ============================================
// 08 - MIDDLEWARE DE AUTENTICAÇÃO
// ============================================

async function authMiddleware(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ error: 'Não autenticado' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.clearCookie('token');
    return res.status(401).json({ error: 'Token inválido' });
  }
}

// Extra - Parte do Admin - JAMAIS MEXER, CASO MEXA, CONFIRA SE REALMENTE ESTÁ CRIANDO, SENÃO, VAI INICIAR O PROJETO SEM USUARIO NENHUM
// Extra - Admin Part - NEVER TOUCH, IF YOU DO, CHECK IF IT IS REALLY CREATING, OTHERWISE IT WILL START THE PROJECT WITHOUT ANY USER

async function ensureAdmin() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: parseInt(process.env.DB_PORT)
    });

    await connection.query(`USE ${process.env.DB_NAME}`);

    const [tables] = await connection.query("SHOW TABLES LIKE 'funcionarios'");

    if (tables.length === 0) {
      console.log(`${cores.amarelo}[DB] Aguardando criacao da tabela funcionarios...${cores.reset}`);
      return;
    }

    const [rows] = await connection.query(
      'SELECT id, email FROM funcionarios WHERE email = ?',
      [process.env.ADMIN_EMAIL]
    );

    if (rows.length === 0) {
      const hash = process.env.ADMIN_PASSWORD_HASH;

      await connection.query(
        `INSERT INTO funcionarios (nome, email, telefone, tipo, password, protegido) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          process.env.ADMIN_NOME,
          process.env.ADMIN_EMAIL,
          process.env.ADMIN_TELEFONE,
          'Chefe de TI',
          hash,
          true
        ]
      );

    } else {
      // vazio pra evitar dor de cabeça de apagar e dar erro em algo
    }
  } catch (error) {
    console.error(`${cores.vermelho}[DB] Erro ao verificar admin: ${error.message}${cores.reset}`);
  } finally {
    if (connection) await connection.end();
  }
}

// ============================================
// 09 - Disparando Metodos de Inicialização
// ============================================
(async () => {
  await initDatabase();
  await ensureAdmin();
})();

// ============================================
// 000 ROTAS 
// ============================================

// ============================================
// 001 TESTE - Usar apenas em caso de erro
// ============================================

// app.get('/api/teste', (req, res) => {
//  res.json({ message: 'Servidor funcionando!' });
// });

// ============================================
// 002 - AUTENTICAÇÃO - LOGIN/LOGOUT
// ============================================

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await pool.query(
      'SELECT id, nome, email, telefone, password, tipo, protegido FROM funcionarios WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuário não encontrado' });
    }

    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Senha incorreta' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, tipo: user.tipo },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        telefone: user.telefone,
        tipo: user.tipo,
        protegido: user.protegido
      }
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro no servidor' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  });
  res.json({ success: true });
});

// ============================================
// 003 - RECUPERAR SENHA 
// ============================================

const resetTokens = new Map();

app.post('/api/auth/request-reset-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'E-mail é obrigatório' });
    }

    const [rows] = await pool.query(
      'SELECT id, nome, email FROM funcionarios WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.json({
        message: 'Se o e-mail estiver cadastrado, você receberá um link de redefinição'
      });
    }

    const user = rows[0];

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 3600000;

    resetTokens.set(token, {
      email: user.email,
      userId: user.id,
      expiresAt
    });

    const appUrl = process.env.APP_URL;
    const resetLink = `${appUrl}/reset-password?token=${token}`;

    const emailSent = await sendResetPasswordEmail(user.email, resetLink, user.nome);

    if (emailSent) {
      res.json({
        message: 'Enviamos um link de redefinição para seu e-mail. Verifique sua caixa de entrada e spam.'
      });
    } else {
      res.json({
        message: 'Não foi possível enviar o e-mail. Por favor, entre em contato com o administrador do sistema.'
      });
    }

  } catch (error) {
    console.error('Erro em request-reset-password:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

app.post('/api/auth/verify-reset-token', (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.json({ valid: false });
  }

  const tokenData = resetTokens.get(token);

  if (!tokenData || tokenData.expiresAt < Date.now()) {
    if (tokenData) resetTokens.delete(token);
    return res.json({ valid: false });
  }

  res.json({ valid: true });
});

app.post('/api/auth/confirm-reset-password', async (req, res) => {
  const { password, token } = req.body;

  if (!password || !token) {
    return res.status(400).json({ error: 'Senha e token são obrigatórios' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres' });
  }

  const tokenData = resetTokens.get(token);

  if (!tokenData || tokenData.expiresAt < Date.now()) {
    if (tokenData) resetTokens.delete(token);
    return res.status(400).json({ error: 'Token inválido ou expirado' });
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await pool.query(
      'UPDATE funcionarios SET password = ? WHERE id = ?',
      [hashedPassword, tokenData.userId]
    );

    resetTokens.delete(token);

    res.json({ message: 'Senha redefinida com sucesso' });

  } catch (error) {
    console.error('Erro ao atualizar senha:', error);
    res.status(500).json({ error: 'Erro ao redefinir senha' });
  }
});

// ============================================
// 004 - Usuário Logado 
// ============================================

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nome, email, telefone, tipo, protegido FROM funcionarios WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({ user: rows[0] });
  } catch (error) {
    res.status(500).json({ error: 'Erro no servidor' });
  }
});

// ============================================
// 005 ESPECÍFICAS - PERMISSÕES
// ============================================

app.get('/api/permissoes/perfil/:perfil', authMiddleware, async (req, res) => {
  try {
    const { perfil } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM permissoes WHERE perfil = ?',
      [perfil]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Permissões não encontradas para este perfil' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Erro ao buscar permissões:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/permissoes/todos', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM permissoes');
    res.json(rows);
  } catch (error) {
    console.error('Erro ao buscar todas permissões:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 006 ESPECÍFICAS - DISPONIBILIDADES
// ============================================

app.post('/api/disponibilidades/todos-dias', authMiddleware, async (req, res) => {
  const { salaId, nomeSala, horarios, ativo } = req.body;

  try {
    const dias = [
      { valor: 2, nome: 'Segunda-feira' },
      { valor: 3, nome: 'Terça-feira' },
      { valor: 4, nome: 'Quarta-feira' },
      { valor: 5, nome: 'Quinta-feira' },
      { valor: 6, nome: 'Sexta-feira' }
    ];

    for (const dia of dias) {
      const [existing] = await pool.query(
        'SELECT id FROM disponibilidades WHERE salaId = ? AND diaSemana = ?',
        [salaId, dia.valor]
      );

      if (existing.length > 0) {
        await pool.query(
          'UPDATE disponibilidades SET horarios = ?, ativo = ? WHERE id = ?',
          [JSON.stringify(horarios), ativo, existing[0].id]
        );
      } else {
        await pool.query(
          'INSERT INTO disponibilidades (salaId, nomeSala, diaSemana, diaNome, horarios, ativo) VALUES (?, ?, ?, ?, ?, ?)',
          [salaId, nomeSala, dia.valor, dia.nome, JSON.stringify(horarios), ativo]
        );
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Erro ao criar disponibilidades:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 0001 - CRUDS 
// ============================================

// ============================================
// 0001 GET - Listar Todos
// ============================================

app.get('/api/:table', async (req, res) => {
  try {
    validateTable(req.params.table);
    const [rows] = await pool.query(`SELECT * FROM ${req.params.table}`);
    res.json(rows);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// 0002 GET COM QUERY
// ============================================

app.get('/api/:table/query', async (req, res) => {
  try {
    validateTable(req.params.table);

    const [columns] = await pool.query(`DESCRIBE ${req.params.table}`);
    const validColumns = columns.map(col => col.Field);

    const conditions = [];
    const values = [];

    for (const [key, value] of Object.entries(req.query)) {
      if (['orderBy', 'order', 'limite', 'page'].includes(key)) continue;

      if (typeof value !== 'string') continue;

      let field = key;
      if (key.endsWith('_gte')) field = key.slice(0, -4);
      else if (key.endsWith('_lte')) field = key.slice(0, -4);
      else if (key.endsWith('_in')) field = key.slice(0, -3);
      else if (key.endsWith('_ne')) field = key.slice(0, -3);
      else if (key.endsWith('_like')) field = key.slice(0, -5);

      if (!validColumns.includes(field)) {
        return res.status(400).json({
          error: `Campo inválido: ${field}. Campos válidos: ${validColumns.join(', ')}`
        });
      }

      if (key.endsWith('_gte')) {
        conditions.push(`${field} >= ?`);
        values.push(value);
      }
      else if (key.endsWith('_lte')) {
        conditions.push(`${field} <= ?`);
        values.push(value);
      }
      else if (key.endsWith('_in') && value.includes(',')) {
        const items = value.split(',');
        const placeholders = items.map(() => '?').join(',');
        conditions.push(`${field} IN (${placeholders})`);
        values.push(...items);
      }
      else if (key.endsWith('_ne')) {
        conditions.push(`${field} != ?`);
        values.push(value);
      }
      else if (key.endsWith('_like')) {
        conditions.push(`${field} LIKE ?`);
        values.push(`%${value}%`);
      }
      else {
        conditions.push(`${key} = ?`);
        values.push(value);
      }
    }

    let sql = `SELECT * FROM ${req.params.table}`;

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    if (req.query.orderBy) {
      const orderBy = req.query.orderBy;
      if (!validColumns.includes(orderBy)) {
        return res.status(400).json({ error: `Campo orderBy inválido: ${orderBy}` });
      }
      const order = req.query.order === 'DESC' ? 'DESC' : 'ASC';
      sql += ` ORDER BY ${orderBy} ${order}`;
    }

    if (req.query.limite) {
      const limite = parseInt(req.query.limite);
      if (isNaN(limite) || limite <= 0) {
        return res.status(400).json({ error: 'Limite deve ser um número positivo' });
      }
      sql += ` LIMIT ${limite}`;
    }

    const [rows] = await pool.query(sql, values);
    res.json(rows);
  } catch (error) {
    console.error('Erro na query:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 0003 - GET por ID
// ============================================

app.get('/api/:table/:id', async (req, res) => {
  try {
    validateTable(req.params.table);

    const pk = getPrimaryKey(req.params.table);

    if (isCompositeKey(req.params.table)) {
      return res.status(400).json({ error: 'Tabela com chave composta, use query parameters' });
    }

    const [rows] = await pool.query(
      `SELECT * FROM ${req.params.table} WHERE ${pk} = ?`,
      [req.params.id]
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 0004 - POST - Criar
// ============================================

app.post('/api/:table', authMiddleware, async (req, res) => {
  try {
    validateTable(req.params.table);

    const validationError = validateRequiredFields(req.params.table, req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    let data = { ...req.body };

    if (req.params.table === 'funcionarios' && data.password) {
      const salt = await bcrypt.genSalt(10);
      data.password = await bcrypt.hash(data.password, salt);
    }

    delete data.createdAt;
    delete data.updatedAt;
    delete data.id;

    if (data.data) {
      data.data = data.data.split('T')[0];
    }

    for (let key in data) {
      if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) {
        data[key] = JSON.stringify(data[key]);
      }
    }

    const result = await pool.query(
      `INSERT INTO ${req.params.table} SET ?`,
      [data]
    );

    if (req.params.table === 'permissoes') {
      res.status(201).json({ perfil: data.perfil });
    } else {
      res.status(201).json({ id: result[0].insertId });
    }
  } catch (error) {
    console.error('Erro no POST:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 0005 - PUT - Atualizar
// ============================================

app.put('/api/:table/:id', authMiddleware, async (req, res) => {
  try {
    validateTable(req.params.table);

    if (req.params.table === 'permissoes') {
      let data = { ...req.body };
      delete data.perfil;
      delete data.createdAt;

      for (let key in data) {
        if (typeof data[key] === 'object' && data[key] !== null) {
          data[key] = JSON.stringify(data[key]);
        }
      }

      await pool.query(
        `UPDATE permissoes SET ? WHERE perfil = ?`,
        [data, req.params.id]
      );

      return res.json({ success: true });
    }

    let data = { ...req.body };

    if (req.params.table === 'funcionarios') {
      const [rows] = await pool.query(
        'SELECT email, protegido FROM funcionarios WHERE id = ?',
        [req.params.id]
      );

      if (rows.length > 0 && rows[0].email === (process.env.ADMIN_EMAIL)) {
        if (data.email || data.password) {
          return res.status(403).json({ error: 'Não é possível alterar email ou senha do administrador' });
        }
      }

      if (data.password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(data.password, salt);
      }
    }

    if (data.createdAt) delete data.createdAt;
    if (data.updatedAt) delete data.updatedAt;

    for (let key in data) {
      if (typeof data[key] === 'object' && data[key] !== null) {
        data[key] = JSON.stringify(data[key]);
      }
    }

    const pk = getPrimaryKey(req.params.table);
    await pool.query(
      `UPDATE ${req.params.table} SET ? WHERE ${pk} = ?`,
      [data, req.params.id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 0006 - DELETE - Remover
// ============================================

app.delete('/api/:table/:id', authMiddleware, async (req, res) => {
  try {
    validateTable(req.params.table);

    if (req.params.table === 'permissoes') {
      return res.status(403).json({ error: 'Não é possível excluir permissões padrão do sistema' });
    }

    if (req.params.table === 'funcionarios') {
      const [rows] = await pool.query(
        'SELECT email, protegido FROM funcionarios WHERE id = ?',
        [req.params.id]
      );

      if (rows.length > 0) {
        if (rows[0].email === (process.env.ADMIN_EMAIL)) {
          return res.status(403).json({ error: 'Usuário administrador não pode ser excluído' });
        }
        if (rows[0].protegido === 1) {
          return res.status(403).json({ error: 'Usuário protegido não pode ser excluído' });
        }
      }
    }

    const pk = getPrimaryKey(req.params.table);
    await pool.query(
      `DELETE FROM ${req.params.table} WHERE ${pk} = ?`,
      [req.params.id]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// 1 - INICIALIZAÇÃO DO SERVIDOR - ALTERADO AQUI
// ============================================

const PORT = process.env.PORT || 3000;

// ✅ ALTERAÇÃO 2: Servidor escutando em todas as interfaces (0.0.0.0)
app.listen(PORT, '0.0.0.0', () => {
  console.log('\n========================================');
  console.log(`${cores.verde}🚀 SERVIDOR INICIADO${cores.reset}`);
  console.log('========================================');
  console.log(`📍 Local:  ${cores.ciano}http://localhost:${PORT}${cores.reset}`);
  console.log(`📍 Rede:   ${cores.ciano}http://192.168.18.164:${PORT}${cores.reset}`);
  console.log('========================================');
  console.log(`📊 Banco:  ${cores.amarelo}${process.env.DB_NAME || 'Não configurado'}${cores.reset}`);
  console.log(`📧 Email:  ${cores.amarelo}${process.env.EMAIL_USER || 'Não configurado'}${cores.reset}`);
  console.log(`🔗 API:    ${cores.verde}http://192.168.18.164:${PORT}/api${cores.reset}`);
  console.log('========================================');
  console.log(`${cores.verde}✅ Servidor pronto para receber requisições!${cores.reset}\n`);
});

// ✅ ALTERAÇÃO 3: Tratamento de erro do servidor
app.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`${cores.vermelho}❌ Porta ${PORT} já está em uso!${cores.reset}`);
    console.log(`${cores.amarelo}💡 Dica: Feche outros servidores ou mude a porta no .env${cores.reset}`);
  } else {
    console.error(`${cores.vermelho}❌ Erro no servidor: ${error.message}${cores.reset}`);
  }
});