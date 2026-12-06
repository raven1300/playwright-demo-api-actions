import { createApp } from './app';

const port = Number(process.env.PORT ?? 3001);
const testMode = process.env.TEST_MODE === 'true';

createApp({ testMode }).listen(port, () => {
  console.log(`API listening on http://localhost:${port}${testMode ? ' (test mode)' : ''}`);
});
