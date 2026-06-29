const bcrypt = require('bcryptjs');

// ============================================
// VERIFICAÇÃO DE SENHA DO ADMIN
// ============================================

const hashNoBanco = '$2a$10$1E6Z48H9urpqfhF0V6sEYuSAcJ8yCP5v5aOgLdJbKr8SAlmVP9V2i'; // Aqui Voce põe o Hash
const senhaDigitada = 'admin123'; // Aqui você põe a senha que deveria ser

try {
  const isValid = bcrypt.compareSync(senhaDigitada, hashNoBanco);
  
  console.log('\n========================================');
  console.log('🔐 VERIFICANDO SENHA DO ADMIN');
  console.log('========================================');
  console.log(`📝 Senha testada: ${senhaDigitada}`);
  console.log(`✅ Senha válida: ${isValid ? 'SIM ✓' : 'NÃO ✗'}`);
  console.log('========================================\n');
  
} catch (error) {
  console.error('❌ Erro ao verificar senha:', error.message);
}