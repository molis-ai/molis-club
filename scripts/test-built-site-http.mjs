import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createTestHarness } from 'wrangler';

const server = createTestHarness({
  workers: [{ configPath: 'dist/server/wrangler.json' }],
});

try {
  const { url } = await server.listen();
  const tests = spawn('npm', ['run', 'test:http'], {
    env: {
      ...process.env,
      TEST_ORIGIN: url.origin,
      MOLIS_CLUB_TEST_ORIGIN: url.origin,
    },
    stdio: 'inherit',
  });
  const [code] = await once(tests, 'exit');
  process.exitCode = code ?? 1;
} finally {
  await server.close();
}
