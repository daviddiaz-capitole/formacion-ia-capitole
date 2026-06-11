# Mundial 2026 — App de Predicciones de Quiniela

**Fecha:** 2026-06-11  
**Estado:** Aprobado

---

## 1. Objetivo

Web app para un grupo cerrado de usuarios que predice los resultados de los partidos del Mundial de Fútbol 2026. Cada usuario introduce su marcador esperado antes del inicio del partido. Al finalizar, el sistema calcula puntos según el nivel de acierto y muestra una clasificación global del grupo.

---

## 2. Alcance

### Incluido
- Registro con código de invitación y login con usuario/contraseña
- Visualización de partidos sincronizados desde football-data.org
- Formulario de predicción por partido (bloqueado al inicio del partido)
- Sistema de puntos por niveles
- Ranking en tiempo real
- Panel de admin para confirmar resultados reales y sincronizar partidos

### Excluido
- Chat o comentarios entre usuarios
- Notificaciones push o email
- Predicciones de fase de grupos cruzadas (solo partido a partido)
- App móvil nativa

---

## 3. Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| Auth | NextAuth.js v5 (credenciales) |
| ORM | Prisma |
| BD desarrollo | SQLite |
| BD producción | PostgreSQL |
| Estilos | Tailwind CSS |
| API externa | football-data.org (plan gratuito) |
| Tests unitarios | Vitest |
| Tests E2E | Playwright |

---

## 4. Modelo de datos

```prisma
model User {
  id           String       @id @default(cuid())
  name         String
  email        String       @unique
  password     String       // bcrypt hash
  role         Role         @default(USER)
  predicciones Prediccion[]
  createdAt    DateTime     @default(now())
}

model Partido {
  id           String        @id @default(cuid())
  externalId   String        @unique
  equipoLocal  String
  equipoVisita String
  fase         String
  fechaHora    DateTime
  golesLocal   Int?
  golesVisita  Int?
  estado       EstadoPartido @default(PENDIENTE)
  predicciones Prediccion[]
}

model Prediccion {
  id          String  @id @default(cuid())
  userId      String
  partidoId   String
  golesLocal  Int
  golesVisita Int
  puntos      Int?
  user        User    @relation(fields: [userId], references: [id])
  partido     Partido @relation(fields: [partidoId], references: [id])
  @@unique([userId, partidoId])
}

model CodigoInvitacion {
  id        String   @id @default(cuid())
  codigo    String   @unique
  usado     Boolean  @default(false)  // uso único: una vez registrado, queda inutilizable
  createdAt DateTime @default(now())
}

enum Role          { USER ADMIN }
enum EstadoPartido { PENDIENTE FINALIZADO }  // PENDIENTE hasta que el admin confirma el resultado
```

---

## 5. Sistema de puntos

| Condición | Puntos |
|---|---|
| Marcador exacto (ej. predijo 2-1, fue 2-1) | 3 |
| Ganador correcto + misma diferencia de goles (predijo 2-0, fue 3-1 → diferencia 2 en ambos) | 2 |
| Solo ganador o empate correcto (sin importar marcador ni diferencia) | 1 |
| Ningún acierto | 0 |

La lógica reside en `src/lib/scoring.ts` y se ejecuta al confirmar el resultado real desde el panel de admin.

---

## 6. Estructura de carpetas

```
src/
  app/
    (auth)/
      login/page.tsx
      register/page.tsx
    dashboard/page.tsx          ← ranking + resumen
    partidos/
      page.tsx                  ← lista de partidos con filtros
      [id]/page.tsx             ← detalle + formulario de predicción
    admin/
      page.tsx                  ← gestionar resultados y sincronizar
    api/
      auth/[...nextauth]/route.ts
      partidos/
        route.ts                ← GET lista
        sync/route.ts           ← POST sincronizar desde football-data.org
      predicciones/
        route.ts                ← POST crear/actualizar predicción
      ranking/
        route.ts                ← GET clasificación
  lib/
    db.ts                       ← cliente Prisma singleton
    football-api.ts             ← wrapper football-data.org con caché 1h
    scoring.ts                  ← función pura de cálculo de puntos
    auth.ts                     ← config NextAuth
  components/
    MatchCard.tsx
    PredictionForm.tsx
    Leaderboard.tsx
    AdminResultForm.tsx
```

---

## 7. Pantallas

| Pantalla | Ruta | Acceso |
|---|---|---|
| Login | `/login` | Público |
| Registro | `/register` | Público (requiere código de invitación) |
| Dashboard / Ranking | `/dashboard` | Autenticado |
| Lista de partidos | `/partidos` | Autenticado |
| Detalle + predicción | `/partidos/[id]` | Autenticado |
| Panel admin | `/admin` | Solo ADMIN |

---

## 8. Flujos clave

### Registro
1. Usuario accede a `/register` e introduce nombre, email, contraseña y código de invitación.
2. El servidor valida que el código existe y no ha sido usado.
3. Se crea el usuario con contraseña hasheada (bcrypt) y se marca el código como usado.

### Predicción
1. Usuario entra a `/partidos/[id]`.
2. Si `partido.fechaHora > now()` y `partido.estado === PENDIENTE`, puede introducir/editar su predicción.
3. Al guardar, el servidor re-valida el plazo antes de persistir.
4. Si el partido ya comenzó, el formulario muestra solo lectura.

### Confirmar resultado (admin)
1. Admin entra a `/admin`, selecciona un partido `PENDIENTE` o `EN_JUEGO`.
2. Introduce el marcador real y confirma.
3. El servidor actualiza `golesLocal`, `golesVisita`, `estado = FINALIZADO`.
4. Se ejecuta `scoring.ts` sobre todas las predicciones del partido y se persisten los puntos.

### Sincronización de partidos
1. Admin pulsa "Sincronizar" en `/admin`.
2. Se llama a `POST /api/partidos/sync`.
3. El servidor consulta football-data.org (con caché de 1h) y hace upsert de partidos en BD.

---

## 9. Manejo de errores

| Escenario | Comportamiento |
|---|---|
| football-data.org no responde | Log de error, se usan datos en BD, mensaje en panel admin |
| Predicción fuera de plazo | Error 400 con mensaje claro al usuario |
| Acceso sin autenticar | Redirect a `/login` |
| Acceso a `/admin` sin rol ADMIN | Error 403 |
| Código de invitación ya usado o inexistente | Error 400 con mensaje |

---

## 10. Testing

- **Unit (Vitest):** función `scoring.ts` con todos los casos de la tabla de puntos.
- **Integration (Vitest + Prisma en SQLite en memoria):** endpoints `/api/predicciones` y `/api/ranking`.
- **E2E (Playwright):** flujo completo — registro → login → predecir partido → ver ranking actualizado.
