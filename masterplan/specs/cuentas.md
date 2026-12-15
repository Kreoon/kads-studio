# Spec · cuentas

**Capacidad:** cuentas · **Kit:** `masterplan:kit-auth` · **Actualizado:** 2026-12-14

## Propósito
Entrar con Google o con enlace al correo; solo cuentas invitadas pueden gastar.

## Fuera de alcance
Roles, contraseñas y cobro a terceros.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| AUTH-001 | CUANDO una persona invitada entra con Google EL SISTEMA DEBE crear o abrir su sesión y mostrar Productos la primera vez, o Mis anuncios si ya tiene | debe | `tests/e2e/entrar.spec.ts` |
| AUTH-002 | CUANDO una persona invitada pide el enlace al correo y lo abre EL SISTEMA DEBE abrir su sesión | debe | `src/modules/cuentas/cuentas.test.ts` |
| AUTH-003 | SI una petición a `/api/*` (salvo `/api/salud`) no trae un JWT válido ENTONCES EL SISTEMA DEBE responder 401 sin leer ni escribir datos | debe | `tests/api/auth.test.ts` |
| AUTH-004 | SI el correo verificado de la sesión no está en `CORREOS_PERMITIDOS` ENTONCES EL SISTEMA DEBE responder 403, no llamar a ningún proveedor y mostrar «Esta cuenta no está invitada» | debe | `tests/api/auth.test.ts` |
| AUTH-005 | CUANDO no hay sesión EL SISTEMA DEBE redirigir toda pantalla a Entrar | debe | `tests/e2e/entrar.spec.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
