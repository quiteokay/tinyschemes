// The languages the public app has besides English (public/langs.json). While they are paused, tests look at English only. ALL_LANGS=yes looks at all of them, also at texts that were never translated in the meantime
import fs from 'node:fs';
export const OTHER = process.env.ALL_LANGS ? ['de', 'es', 'zh', 'ar'] : JSON.parse(fs.readFileSync(new URL('../public/langs.json', import.meta.url), 'utf8'));
