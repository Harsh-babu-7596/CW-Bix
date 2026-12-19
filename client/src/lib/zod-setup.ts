import { z } from 'zod';

// Zod normally probes `new Function` to speed up validation. The site's security policy forbids eval,
// so the probe is blocked (harmless, but logged as a violation). jitless skips the probe entirely.
z.config({ jitless: true });
