# Gate global · Kads Studio

## Gate rápido (al integrar cada ola)
```
npm run lint
npm run typecheck
npm test
```

## Gate completo (antes de publicar)
```
npm ci
npm run lint
npm run typecheck
npm test
npm run db:test
npm run test:e2e
npm run build
npm run mp:modulos
npm run mp:deriva
npm audit --omit=dev
```
Todo sale 0. Las pruebas corren con `MODO_PRUEBA=1`: no gastan.

## Preparación humana (Alexander)
| Antes de la ola | Qué |
|---|---|
| 2 | Proyecto de Supabase de pruebas (≈US$10/mes) en Kreoon y sus claves en `.env.local` |
| 4 | Google como proveedor de login en Supabase; correos invitados; clave de AI Gateway; guía de estilo UGC |
| 7 | Cuentas y claves de APIMart y ElevenLabs con límite de gasto; voces; «sí» a la prueba pagada |
| 8 | Proyecto de Vercel Pro en Kreoon conectado (la prueba real del montaje) |

## Lista de lanzamiento (manual)
- Supabase de producción en Pro, con migraciones aplicadas antes del deploy y copia previa.
- Variables de producción, `MODO_PRUEBA=0`, URL de redirección de login.
- Restauración de una copia probada (`docs/restauracion.md`).
- `/api/salud` y un anuncio real con su «sí»; subirlo a Meta Ads y TikTok sin errores.
- Licencia de la música confirmada antes de publicar un anuncio.
- Aviso de privacidad publicado antes de que entren otras personas.
- Volver atrás: promover el deploy anterior en Vercel.
