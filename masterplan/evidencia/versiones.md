## Versiones verificadas · 2026-12-14
Fuente `npm:<pkg>` = `npm view` al registro oficial (dist-tag `latest`); URL = página consultada. Fecha = día de la consulta.

| Paquete | Versión | Estado | Peer deps / engines relevantes | Breaking que importa | Fuente | Fecha |
|---|---|---|---|---|---|---|
| react | 19.3.1 | estable | - | - | npm:react | 2026-12-14 |
| react-dom | 19.3.1 | estable | react ^19.3.1 (mismo número) | - | npm:react-dom | 2026-12-14 |
| vite | 8.4.3 (publicada hoy) | estable | Node ^20.19 o >=22.12 | 8: Rolldown/Oxc; `build.rolldownOptions` | npm:vite | 2026-12-14 |
| @vitejs/plugin-react | 6.3.1 | estable | vite ^8; babel y compiler opcionales | 6: sin Babel ni opción `babel` | npm:@vitejs/plugin-react | 2026-12-14 |
| typescript | **6.0.3** (latest: 7.0.2) | estable | ver choque con typescript-eslint | 7: sin API programática | https://registry.npmjs.org/typescript/6.0.3 | 2026-12-14 |
| tailwindcss | 4.3.5 | estable | - | - | npm:tailwindcss | 2026-12-14 |
| @tailwindcss/vite | 4.3.5 | estable | vite ^5.2 a ^8 | - | npm:@tailwindcss/vite | 2026-12-14 |
| shadcn (CLI) | 4.24.1 | estable | Node >=20.18.1 | 4: presets, `--base` radix o base-ui | npm:shadcn | 2026-12-14 |
| @tanstack/react-query | 5.108.7 | estable | react ^18 o ^19 | - | npm:@tanstack/react-query | 2026-12-14 |
| react-router | 8.5.4 | estable | react y react-dom >=19.2.7; Node >=22.22 | 8: solo ESM; sin `react-router-dom` | npm:react-router | 2026-12-14 |
| zod | 4.6.7 | estable | - | 4: `error` en vez de `message`; `z.email()` | npm:zod | 2026-12-14 |
| react-hook-form | 7.93.0 | estable | react ^16.8 a ^19 | - (8 solo en beta) | npm:react-hook-form | 2026-12-14 |
| @hookform/resolvers | 7.0.19 (publicada hoy) | estable | react-hook-form ^7.55; zod ^3.25 o ^4 | Changelog NO VERIFICADO | https://registry.npmjs.org/@hookform/resolvers/latest | 2026-12-14 |
| @supabase/supabase-js | 2.120.0 | estable | Node >=22 | Sin Node 20 desde 2.110.0 | npm:@supabase/supabase-js | 2026-12-14 |
| supabase (CLI) | 3.6.0 | estable | Node: NO VERIFICADO | 3: local por defecto (ver abajo) | npm:supabase | 2026-12-14 |
| express | 5.3.0 | estable | Node >=18 | 5 frente a 4: guía NO VERIFICADA | npm:express | 2026-12-14 |
| @types/express | 5.0.6 | estable | - | - | npm:@types/express | 2026-12-14 |
| vitest | 5.1.2 | estable | vite ^6.4, ^7 u ^8; Node ^22.12, ^24 o >=26 | 5: `clearMocks` true; `vi.mock` solo arriba | npm:vitest | 2026-12-14 |
| @testing-library/react | 16.3.3 | estable | pide además @testing-library/dom ^10 | - | npm:@testing-library/react | 2026-12-14 |
| jsdom | 31.3.0 | estable | Node ^22.22.2, **^24.15.0** o >=26 | 31: `@napi-rs/canvas`; nuevo motor CSS | npm:jsdom | 2026-12-14 |
| @playwright/test | 1.66.0 | estable | Node >=20 | - | npm:@playwright/test | 2026-12-14 |
| eslint | 10.17.0 | estable | Node ^20.19, ^22.13 o >=24 | 10: solo `eslint.config.*` | npm:eslint | 2026-12-14 |
| typescript-eslint | 8.76.0 | estable | eslint 8.57 a 10; **typescript >=4.8.4 <6.1.0** | - | npm:typescript-eslint | 2026-12-14 |
| prettier | 3.10.3 | estable | - (4 solo en alpha) | - | npm:prettier | 2026-12-14 |
| remotion | 4.0.550 | estable | react y react-dom >=16.8 | - | npm:remotion | 2026-12-14 |
| @remotion/renderer | 4.0.550 | estable | react >=16.8 | - | npm:@remotion/renderer | 2026-12-14 |
| @remotion/bundler | 4.0.550 | estable | react >=16.8 | - | npm:@remotion/bundler | 2026-12-14 |
| @remotion/captions | 4.0.550 | estable | - | - | npm:@remotion/captions | 2026-12-14 |
| @sentry/react | 11.27.0 | estable | react 17 a 19; react-router 6 a 8 | 11: `dataCollection` recoge más por defecto | npm:@sentry/react | 2026-12-14 |
| @testing-library/dom (extra) | 10.4.2 | estable | - | - | https://registry.npmjs.org/@testing-library/dom/latest | 2026-12-14 |
| @eslint/js (extra) | 10.0.1 | estable | eslint ^10 | - | https://registry.npmjs.org/@eslint/js/latest | 2026-12-14 |
| eslint-plugin-react-hooks (extra) | 7.1.1 | estable | eslint hasta ^10 | - | https://registry.npmjs.org/eslint-plugin-react-hooks/latest | 2026-12-14 |
| eslint-plugin-react-refresh (extra) | 0.5.8 | estable | eslint ^9 o ^10 | - | https://registry.npmjs.org/eslint-plugin-react-refresh/latest | 2026-12-14 |

## Compatibilidad cruzada
- CHOQUE: typescript 7.0.2 contra typescript-eslint 8.76.0 (<6.1.0). Fijar `typescript@~6.0.3`. https://typescript-eslint.io/users/dependency-versions/
- Si se quiere `tsc` 7: alias `@typescript/native: npm:typescript@^7.0.2` y `typescript: npm:@typescript/typescript6@^6.0.2`. https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- TS 7 (y deprecaciones de 6): fuera `baseUrl`, `moduleResolution node`, `target es5`; en 7 `types` es `[]` por defecto.
- ESLint 10: sin choque en los plugins de la tabla.
- Node: usar 24.15.0 o superior (lo exige jsdom); en `engines` poner `24.x` y revisar la versión de CI.

## Guías de breaking changes consultadas
- https://vite.dev/guide/migration · https://vitest.dev/guide/migration.html · https://eslint.org/docs/latest/use/migrate-to-10.0.0
- https://raw.githubusercontent.com/remix-run/react-router/main/CHANGELOG.md (leído en parte) · https://zod.dev/v4/changelog
- https://docs.sentry.io/platforms/javascript/guides/react/migration/v10-to-v11/ (quitar `sendDefaultPii`; configurar `dataCollection`)
- https://supabase.com/docs/guides/local-development/cli/migrating-to-v3: `--remote` para tocar el proyecto hospedado; `--yes` en CI o con agentes.

## Supabase hoy (consultado 2026-12-14)
- Claves: usar `sb_publishable_` (navegador) y `sb_secret_` (servidor). `anon`/`service_role` se deprecan "a inicios de 2027" (sin día). Las nuevas van en el header `apikey`, no en `Authorization: Bearer`. https://supabase.com/docs/guides/api/api-keys
- JWT en Express: `getClaims(token)`. Con llaves asimétricas (ES256/RS256) valida local contra `/auth/v1/.well-known/jwks.json`; con secreto simétrico llama a Auth en cada vez. Alternativa: `jose`. Caché de 10 min en el borde más 10 en la librería. No usar `getSession` para autorizar. https://supabase.com/docs/guides/auth/signing-keys · https://supabase.com/docs/reference/javascript/auth-getclaims
- Storage: tamaño máximo por archivo Free 50 MB; Pro hasta 500 GB (configurable). Subida estándar hasta 6 MB; más grande, reanudable. https://supabase.com/docs/guides/storage/uploads/file-limits · https://supabase.com/docs/guides/storage/uploads/standard-uploads
- Free: 1 GB Storage, 5 GB egress, 200 conexiones Realtime, 2 proyectos activos, pausa tras 1 semana sin actividad. Pro: desde $25/mes, 100 GB (luego $0.0213/GB), 250 GB egress (luego $0.09/GB), 500 conexiones. https://supabase.com/pricing
- Proyecto adicional en Pro: desde $10/mes (Micro, $0.01344/h; unos $9.81 por 730 h, cálculo propio). El crédito de $10 cubre uno. https://supabase.com/docs/guides/platform/manage-your-usage/compute
- Realtime para una fila: la guía prefiere **Broadcast** desde trigger (`realtime.broadcast_changes`, canal `private: true`); `postgres_changes` es más simple y escala peor. https://supabase.com/docs/guides/realtime/subscribing-to-database-changes
- OJO (regla RLS del proyecto): el ejemplo oficial usa `using (true)`. Filtrar por `realtime.topic()` y `auth.uid()`, y desactivar "Allow public access". https://supabase.com/docs/guides/realtime/authorization

## Licencia de Remotion (consultada 2026-12-14)
- Gratis para: individuos; empresas con fines de lucro de hasta 3 empleados; organizaciones sin ánimo de lucro; evaluación sin uso comercial. https://raw.githubusercontent.com/remotion-dev/remotion/main/LICENSE.md
- Se suman las personas de colaboradores, agencias o freelancers que operen el mismo proyecto.
- Sin licencia gratis: Automators $0.01 por render, mínimo $100/mes (flujos automáticos como este); Creators $25/mes por puesto. https://www.remotion.dev/docs/license/pricing.md
- En un SaaS: permitido que el usuario renderice desde tus plantillas; no que suba su propio código Remotion. Telemetría obligatoria para Automators desde Remotion 5.0. https://www.remotion.dev/docs/license/faq.md

## No verificado
- Guía de migración de Express 5, changelog de @hookform/resolvers 7 y Node mínimo de la CLI de Supabase: verificar antes de instalar.
- Instalación conjunta real (`npm install`) sin probar: los cruces salen de los peer deps declarados.

## Recién publicadas (fecha de npm, UTC)
- 2026-12-15 00:41: @hookform/resolvers 7.0.19 (anterior en la lista: 7.0.18, sin revisar).
- 2026-12-14: vite 8.4.3, typescript-eslint 8.76.0, prettier 3.10.3, remotion y @remotion/* 4.0.550.
- 2026-12-13: jsdom 31.3.0. Fijar versiones exactas en el lockfile y probar antes de dar por buenas.
