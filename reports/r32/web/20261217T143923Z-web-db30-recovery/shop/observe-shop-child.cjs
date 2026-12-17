'use strict';
// Receive only the Shop runner's completed spawn metadata. The original spawn executes unchanged.
const processes = require('node:child_process');
const path = require('node:path');
const passThrough = processes.spawnSync;
processes.spawnSync = function observe(command, args, options) {
  const result = passThrough.call(this, command, args, options);
  if (command === process.execPath && args?.[0] === '--test' &&
      path.basename(args[1] || '') === 'shop_v2_full_chain.qa.test.cjs') {
    process.stderr.write('shop_child_receipt=' + JSON.stringify({
      test_command: 'node --test', status: result.status, signal: result.signal,
      spawn_error: result.error?.code ?? null
    }) + '\n');
  }
  return result;
};
