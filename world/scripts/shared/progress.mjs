// all-tests.mjs loads this file in each test process. It adds one mark after each test, so the progress bar is exact.
import { appendFileSync } from 'node:fs';
import { env } from 'node:process';
import { afterEach } from 'node:test';

if (env.ORDAREN_DONE) afterEach(() => appendFileSync(env.ORDAREN_DONE, '.'));
