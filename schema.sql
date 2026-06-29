        -- ============================================
        -- 00 - TABELAS
        -- ============================================

        -- ============================================
        -- 01 - Funcionarios
        -- ============================================

        CREATE TABLE IF NOT EXISTS funcionarios (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            telefone VARCHAR(20),
            tipo VARCHAR(50) NOT NULL DEFAULT 'Professor',
            password VARCHAR(255) NOT NULL,
            protegido BOOLEAN DEFAULT FALSE,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- ============================================
        -- 02 - Perfis
        -- ============================================

        CREATE TABLE IF NOT EXISTS perfis (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome VARCHAR(50) NOT NULL UNIQUE,
            descricao TEXT,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- ============================================
        -- 03 - Permissoes
        -- ============================================

        CREATE TABLE IF NOT EXISTS permissoes (
            perfil VARCHAR(50) PRIMARY KEY,
            verDashboard BOOLEAN DEFAULT FALSE,
            agendarSala BOOLEAN DEFAULT FALSE,
            cancelarAgendamento BOOLEAN DEFAULT FALSE,
            verSalas BOOLEAN DEFAULT FALSE,
            gerenciarSalas BOOLEAN DEFAULT FALSE,
            gerenciarDisponibilidade BOOLEAN DEFAULT FALSE,
            verUsuarios BOOLEAN DEFAULT FALSE,
            gerenciarUsuarios BOOLEAN DEFAULT FALSE,
            verRelatorios BOOLEAN DEFAULT FALSE,
            gerarRelatorios BOOLEAN DEFAULT FALSE,
            verLogs BOOLEAN DEFAULT FALSE,
            gerenciarRecursos BOOLEAN DEFAULT FALSE,
            gerenciarPerfis BOOLEAN DEFAULT FALSE,
            manutencaoSistema BOOLEAN DEFAULT FALSE
        );

        -- ============================================
        -- 04 - Funcionario Perfil
        -- ============================================

        CREATE TABLE IF NOT EXISTS funcionario_perfil (
            funcionarioId INT,
            perfilId INT,
            status VARCHAR(20) DEFAULT 'Ativo',
            PRIMARY KEY (funcionarioId, perfilId),
            FOREIGN KEY (funcionarioId) REFERENCES funcionarios(id) ON DELETE CASCADE,
            FOREIGN KEY (perfilId) REFERENCES perfis(id) ON DELETE CASCADE
        );

        -- ============================================
        -- 05 - Salas
        -- ============================================

        CREATE TABLE IF NOT EXISTS salas (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome VARCHAR(100) NOT NULL,
            tipoAmbiente VARCHAR(50) NOT NULL,
            capacidade INT NOT NULL,
            recursos JSON,
            descricao TEXT,
            ativa BOOLEAN DEFAULT TRUE,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- ============================================
        -- 06 - Recursos
        -- ============================================

        CREATE TABLE IF NOT EXISTS recursos (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome VARCHAR(100) NOT NULL,
            descricao TEXT,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- ============================================
        -- 07 - Sala Recurso
        -- ============================================

        CREATE TABLE IF NOT EXISTS sala_recurso (
            salaId INT,
            recursoId INT,
            quantidade INT DEFAULT 1,
            PRIMARY KEY (salaId, recursoId),
            FOREIGN KEY (salaId) REFERENCES salas(id) ON DELETE CASCADE,
            FOREIGN KEY (recursoId) REFERENCES recursos(id) ON DELETE CASCADE
        );

        -- ============================================
        -- 08 - Disponibilidades
        -- ============================================

        CREATE TABLE IF NOT EXISTS disponibilidades (
            id INT PRIMARY KEY AUTO_INCREMENT,
            salaId INT NOT NULL,
            nomeSala VARCHAR(100) NOT NULL,
            diaSemana INT NOT NULL,
            diaNome VARCHAR(20) NOT NULL,
            horarios JSON NOT NULL,
            ativo BOOLEAN DEFAULT TRUE,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (salaId) REFERENCES salas(id) ON DELETE CASCADE
        );

        -- ============================================
        -- 09 - Status
        -- ============================================

        CREATE TABLE IF NOT EXISTS status (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome_status VARCHAR(30) NOT NULL UNIQUE,
            descricao VARCHAR(100)
        );

        -- ============================================
        -- 010 - Reservas
        -- ============================================

        CREATE TABLE IF NOT EXISTS reservas (
            id INT PRIMARY KEY AUTO_INCREMENT,
            salaId INT NOT NULL,
            salaNome VARCHAR(100) NOT NULL,
            usuarioId INT NOT NULL,
            usuarioNome VARCHAR(100) NOT NULL,
            data DATE NOT NULL,
            horario INT NOT NULL,
            status VARCHAR(20) DEFAULT 'confirmada',
            motivo TEXT,
            turma VARCHAR(100) NULL,
            tipoEvento VARCHAR(50) NULL,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (salaId) REFERENCES salas(id) ON DELETE CASCADE,
            FOREIGN KEY (usuarioId) REFERENCES funcionarios(id) ON DELETE CASCADE
        );

        -- ============================================
        -- 011 - Logs
        -- ============================================

        CREATE TABLE IF NOT EXISTS logs (
            id INT PRIMARY KEY AUTO_INCREMENT,
            acao VARCHAR(100) NOT NULL,
            usuarioId INT NOT NULL,
            usuarioNome VARCHAR(100) NOT NULL,
            usuarioTipo VARCHAR(50) NOT NULL,
            detalhes JSON,
            data DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (usuarioId) REFERENCES funcionarios(id) ON DELETE CASCADE
        );

        -- ============================================
        -- 012 - Turmas
        -- ============================================

        CREATE TABLE IF NOT EXISTS turmas (
            id INT PRIMARY KEY AUTO_INCREMENT,
            nome VARCHAR(100) NOT NULL,
            curso VARCHAR(100) NOT NULL,
            periodo VARCHAR(50) NOT NULL,
            ano INT NOT NULL,
            ativa BOOLEAN DEFAULT TRUE,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        );

        -- ============================================
        -- 00 - DADOS PADRAO
        -- ============================================

        -- ============================================
        -- 01 - Perfis
        -- ============================================

        INSERT IGNORE INTO perfis (nome, descricao) VALUES 
            ('Professor', 'Usuario comum que pode agendar salas'),
            ('Funcionario Administrativo', 'Permissoes administrativas basicas'),
            ('Coordenador', 'Permissoes de coordenacao'),
            ('Diretor', 'Permissoes de direcao'),
            ('Chefe de TI', 'Todas as permissoes do sistema');

        -- ============================================
        -- 02 - Permissoes
        -- ============================================

        INSERT IGNORE INTO permissoes (
            perfil, verDashboard, agendarSala, cancelarAgendamento, 
            verSalas, gerenciarSalas, gerenciarDisponibilidade, 
            verUsuarios, gerenciarUsuarios, verRelatorios, gerarRelatorios, 
            verLogs, gerenciarRecursos, gerenciarPerfis, manutencaoSistema
        ) VALUES 
            ('Professor', 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
            ('Funcionario Administrativo', 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0),
            ('Coordenador', 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0),
            ('Diretor', 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0),
            ('Chefe de TI', 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1);

        -- ============================================
        -- 03 - Recursos
        -- ============================================

        INSERT IGNORE INTO recursos (nome, descricao) VALUES
            ('Projetor', 'Projetor multimidia HDMI e VGA'),
            ('Quadro Branco', 'Quadro branco com marcadores'),
            ('Ar Condicionado', 'Ar condicionado split 12000 BTUs'),
            ('Cadeiras', 'Cadeiras estofadas'),
            ('Mesas', 'Mesas para trabalho em grupo'),
            ('Computador', 'Computador com acesso a internet'),
            ('Caixa de Som', 'Caixa de som amplificada'),
            ('Microfone', 'Microfone sem fio');

        -- ============================================
        -- 04 - Salas 
        -- ============================================

        INSERT IGNORE INTO salas (nome, tipoAmbiente, capacidade, recursos, ativa) VALUES
            ('Sala 101', 'sala', 40, '[1,2,3]', TRUE),
            ('Sala 102', 'sala', 40, '[1,2,3]', TRUE),
            ('Laboratorio de Quimica', 'laboratorio', 30, '[1,4,5]', TRUE),
            ('Laboratorio de Informatica', 'sala_informatica', 35, '[1,6,7]', TRUE),
            ('Auditorio Principal', 'auditorio', 150, '[1,3,7,8]', TRUE),
            ('Biblioteca', 'biblioteca', 50, '[4,5]', TRUE),
            ('Quadra Esportiva', 'quadra', 80, '[]', TRUE);