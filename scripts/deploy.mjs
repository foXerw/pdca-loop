import 'dotenv/config';
import { closeSync, openSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Prisma's SQLite engine on Windows can fail to open a missing database.
// Open in append mode so an existing file is never truncated.
const url = process.env.DATABASE_URL;
if (!url?.startsWith('file:')) throw new Error('请在 .env 中设置 SQLite DATABASE_URL');
const path = url.startsWith('file://') ? fileURLToPath(url) : url.slice(5).split('?')[0];
closeSync(openSync(path, 'a'));
const cli = fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url));
execFileSync(process.execPath, [cli, 'migrate', 'deploy'], { stdio: 'inherit' });
