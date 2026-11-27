// ==============================================================================
// DINEQR - ALL APPLICATIONS RUNNER (Pure Node.js)
// Spawns Backend (5001), Customer App (5173), Admin App (5174), and KDS App (5175)
// ==============================================================================

const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');

const services = [
  {
    name: 'BACKEND',
    cmd: process.execPath,
    args: [path.join(root, 'server', 'index.js')],
    cwd: root
  },
  {
    name: 'CUSTOMER-APP',
    cmd: process.execPath,
    args: [path.join(root, 'customer-app', 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '5173', '--host'],
    cwd: path.join(root, 'customer-app')
  },
  {
    name: 'ADMIN-APP',
    cmd: process.execPath,
    args: [path.join(root, 'admin-app', 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '5174', '--host'],
    cwd: path.join(root, 'admin-app')
  },
  {
    name: 'KDS-APP',
    cmd: process.execPath,
    args: [path.join(root, 'kds-app', 'node_modules', 'vite', 'bin', 'vite.js'), '--port', '5175', '--host'],
    cwd: path.join(root, 'kds-app')
  }
];

console.log('================================================================');
console.log('🚀 DINEQR - LAUNCHING ALL 4 APPLICATIONS & SHARED BACKEND');
console.log('================================================================');

const runningChildren = [];

for (const s of services) {
  const child = spawn(s.cmd, s.args, {
    cwd: s.cwd,
    stdio: 'inherit',
    env: process.env
  });

  runningChildren.push(child);

  child.on('error', (err) => {
    console.error(`❌ [${s.name}] Failed to start:`, err.message);
  });

  child.on('exit', (code, signal) => {
    if (code !== 0 && code !== null) {
      console.warn(`⚠️ [${s.name}] exited with code ${code}`);
    }
  });
}

// Clean shutdown handler
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down all DineQR services...');
  for (const c of runningChildren) {
    try { c.kill(); } catch (e) {}
  }
  process.exit(0);
});

process.on('SIGTERM', () => {
  for (const c of runningChildren) {
    try { c.kill(); } catch (e) {}
  }
  process.exit(0);
});

