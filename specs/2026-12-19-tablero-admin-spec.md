# SPEC · Tablero privado de respuestas
`2026-12-19-tablero-admin-spec.md` · Define **qué** se quiere lograr y para quién — no el cómo.

## Overview

Una página oculta (`tablero.html`) donde el equipo Lectua ve las pre-reservas y
opiniones de Lectours y las cuentas creadas en el sitio, sin entrar a Supabase.

## Usuarios objetivo

- **Administradores de Lectua** (cuentas listadas en `lectua_admins`).

## Alcance v1

**Incluye:**
- Inicio de sesión con la cuenta del sitio (Supabase Auth).
- Totales: pre-reservas, personas, opiniones e interés promedio.
- Resumen por ruta y lista de respuestas (la más reciente primero) con todos sus campos y filtro.
- Sección Lectuamigos con las cuentas creadas en el sitio.
- Botón Actualizar y recarga al volver a la pestaña.

**Queda fuera:**
- Las solicitudes de "Quiero ser Lectuamigo", que llegan a un formulario de Google.
- Editar o borrar respuestas desde la página.

## Errores y seguridad

- `noindex`, sin enlaces desde el sitio.
- La lectura la decide Supabase (RLS + `privado.es_admin()`), no la página: otra
  cuenta o un visitante sin sesión reciben cero filas y "Sin acceso".
- Solo se usa la publishable key; nunca la service role.
- Ver `supabase/tablero_admin.sql`.
