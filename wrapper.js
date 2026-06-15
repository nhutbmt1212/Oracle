const fs = require('fs');
const cp = require('child_process');

const logPath = 'D:/GuildeCode/mcp-log.txt';
fs.writeFileSync(logPath, '--- START ---\n', { flag: 'a' });

const log = fs.createWriteStream(logPath, { flags: 'a' });

const child = cp.spawn('node', ['D:/GuildeCode/dist-mcp/oracle-mcp/server.js'], {
  stdio: ['pipe', 'pipe', 'inherit']
});

process.stdin.on('data', d => {
  log.write('IN: ' + d.toString());
  child.stdin.write(d);
});

child.stdout.on('data', d => {
  log.write('OUT: ' + d.toString());
  process.stdout.write(d);
});

child.on('exit', code => {
  log.write('EXIT: ' + code + '\n');
  process.exit(code || 0);
});
