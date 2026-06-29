const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('\n╔════════════════════════════════╗');
console.log('║   GERADOR DE HASH PARA ADMIN   ║');
console.log('╚════════════════════════════════╝\n');

rl.question('🔐 Digite a senha: ', (senha) => {
  if (!senha || senha.trim() === '') {
    console.log('\n❌ Senha não pode ser vazia!\n');
    rl.close();
    return;
  }

  const hash = bcrypt.hashSync(senha, 10);
  
  console.log('\n✅ HASH GERADO:\n');
  console.log(`Senha: ${senha}`);
  console.log(`Hash: ${hash}\n`);
  console.log('📋 Copie para o .env:\n');
  console.log(`ADMIN_PASSWORD_HASH=${hash}\n`);
  
  rl.close();
});