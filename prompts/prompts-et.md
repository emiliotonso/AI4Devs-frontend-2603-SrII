Claude Code con Sonet 4.6

# Primer prompt:

Stack: React 18 + TypeScript + React Bootstrap 2 + React Router DOM v6 · API base: `http://localhost:3010`

---

Actúa como un senior frontend engineer especializado en React y UX.

**Contexto del proyecto**
Trabajamos sobre el repo `AI4Devs-frontend-2603-SrII`. El frontend vive en `frontend/src/` con esta estructura existente:

```
frontend/src
├── components
│   ├── Positions.tsx      ← listado de posiciones (ya existe — tiene botón "Ver proceso")
│   └── ...
├── services
│   └── candidateService.js
├── App.tsx                ← sin router configurado aún
└── index.tsx
```

Stack instalado: React 18, TypeScript 4.9, React Bootstrap 2, React Router DOM v6, react-bootstrap-icons. **No hay axios** — usar `fetch` nativo. **No hay librería DnD** instalada.

**Objetivo**
Crear la página `PositionKanban` — una vista tipo Kanban donde se visualizan y gestionan los candidatos de una posición específica, con drag-and-drop para mover candidatos entre fases.

---

### Endpoints disponibles

**`GET /positions/:id/interviewFlow`** — estructura del proceso:
```json
{
  "positionName": "Senior Backend Engineer",
  "interviewFlow": {
    "id": 1,
    "description": "Standard development interview process",
    "interviewSteps": [
      { "id": 1, "interviewFlowId": 1, "interviewTypeId": 1, "name": "Initial Screening", "orderIndex": 1 },
      { "id": 2, "interviewFlowId": 1, "interviewTypeId": 2, "name": "Technical Interview", "orderIndex": 2 },
      { "id": 3, "interviewFlowId": 1, "interviewTypeId": 3, "name": "Manager Interview", "orderIndex": 2 }
    ]
  }
}
```

**`GET /positions/:id/candidates`** — candidatos en proceso:
```json
[
  { "fullName": "Jane Smith",    "currentInterviewStep": "Technical Interview", "averageScore": 4 },
  { "fullName": "Carlos García", "currentInterviewStep": "Initial Screening",   "averageScore": 0 },
  { "fullName": "John Doe",      "currentInterviewStep": "Manager Interview",   "averageScore": 5 }
]
```

**`PUT /candidates/:id/stage`** — actualiza etapa:
```json
// request
{ "applicationId": "1", "currentInterviewStep": "3" }

// response 200
{
  "message": "Candidate stage updated successfully",
  "data": {
    "id": 1, "positionId": 1, "candidateId": 1,
    "applicationDate": "2024-06-04T13:34:58.304Z",
    "currentInterviewStep": 3, "notes": null, "interviews": []
  }
}
```

---

### Requisitos de UI

1. **Título de la posición** en la parte superior (dato de `GET /positions/:id/interviewFlow`).
2. **Flecha ← a la izquierda del título** que navega de vuelta a `/positions` (usar `useNavigate` de React Router).
3. **Una columna por cada fase** de `interviewSteps`, con el nombre de la fase como header.
4. **Tarjeta por candidato** en la columna correspondiente a su `currentInterviewStep`. Cada tarjeta muestra:
   - Nombre completo.
   - Puntuación media (mostrar `—` si es 0 o null).
5. **Drag-and-drop**: arrastrar una tarjeta a otra columna llama a `PUT /candidates/:id/stage`. Actualizar el estado local optimistamente (mover la tarjeta primero, revertir si el PUT falla).
6. **Responsive**: en desktop las columnas son horizontales; en móvil se apilan verticalmente ocupando todo el ancho (`flex-direction: column` bajo un breakpoint).
7. Loading skeleton mientras cargan los datos. Error state si algún fetch falla.

---

### Librería DnD

Instalar **`@dnd-kit/core`** y **`@dnd-kit/sortable`**:
```sh
cd frontend && npm install @dnd-kit/core @dnd-kit/sortable
```

Razón: es la alternativa moderna a `react-beautiful-dnd` (que está en modo mantenimiento), funciona en mobile y es accesible por defecto. Usá `DndContext` + `useDroppable` por columna + `useDraggable` por tarjeta.

**No** usar HTML5 drag events nativos — pierden el estado en mobile y son inaccesibles.

---

### Arquitectura esperada

```
frontend/src
├── components
│   ├── Positions.tsx                     ← modificar botón "Ver proceso" para navegar a /positions/:id
│   ├── PositionKanban.tsx                ← nuevo — página principal
│   ├── KanbanColumn.tsx                  ← nuevo — columna droppable
│   └── CandidateCard.tsx                 ← nuevo — tarjeta draggable
└── services
    └── positionService.ts                ← nuevo — getCandidatesByPosition, getInterviewFlow, updateCandidateStage
```

**`positionService.ts`** (TypeScript, fetch nativo, base `http://localhost:3010`):
- `getInterviewFlow(positionId: number): Promise<InterviewFlowResponse>`
- `getCandidates(positionId: number): Promise<Candidate[]>`
- `updateCandidateStage(candidateId: number, applicationId: number, stepId: number): Promise<void>`
- Tipar todos los shapes de API con interfaces en el mismo archivo o en `types/position.ts`.
- Lanzar un `Error` con mensaje legible si el response no es ok.

**`PositionKanban.tsx`**:
- Leer `positionId` de `useParams<{ id: string }>()`.
- Llamar a `getInterviewFlow` y `getCandidates` en paralelo con `Promise.all`.
- Mantener `candidates` en estado local para el optimistic update del DnD.
- Al drop: identificar `applicationId` del candidato arrastrado, llamar `updateCandidateStage`, revertir si falla mostrando un toast o alert de Bootstrap.

**`App.tsx`**:
- Configurar `BrowserRouter` + `Routes` con al menos:
  - `/` → componente existente (no lo rompas)
  - `/positions` → `<Positions />`
  - `/positions/:id` → `<PositionKanban />`

---

### Restricciones

1. **TypeScript** en todos los archivos nuevos. Los existentes (`.js`) no los toques salvo `App.tsx`.
2. **No usar `any`**. Tipar los shapes de API.
3. **No instalar axios** — fetch nativo es suficiente y evita una dependencia.
4. **Estilos con React Bootstrap** exclusivamente. Sin CSS-in-JS ni estilos inline excepto para el DnD cursor (`cursor: grab`).
5. **No mockear datos** — el componente debe funcionar contra la API real. Si la API no corre, debe mostrar error state, no datos hardcodeados.
6. El botón **"Ver proceso"** de `Positions.tsx` debe navegar a `/positions/:id`. Actualmente no tiene `id` real en los mocks — agregá un campo `id` al tipo `Position` y a `mockPositions` (values: 1, 2, 3).

---

### Plan de ejecución

1. Leé `App.tsx`, `Positions.tsx` y `services/candidateService.js` para confirmar estructura y patrones.
2. Instalá `@dnd-kit/core` y `@dnd-kit/sortable` desde `frontend/`.
3. Creá `services/positionService.ts` con las 3 funciones tipadas.
4. Creá `CandidateCard.tsx` (useDraggable), `KanbanColumn.tsx` (useDroppable), `PositionKanban.tsx` (DndContext + lógica de estado).
5. Configurá el router en `App.tsx` y actualizá el botón "Ver proceso" en `Positions.tsx`.
6. Verificá manualmente:
   ```
   # Con la API corriendo en :3010:
   Navegar a /positions → ver lista → click "Ver proceso" → kanban de esa posición
   Arrastrar una tarjeta → verificar que el PUT se dispara y la tarjeta queda en la nueva columna
   ```

---

### Salida esperada

Al terminar devolveme:
- Archivos creados / modificados con decisiones de diseño destacadas.
- Cómo manejaste el optimistic update y el rollback en DnD.
- Edge cases cubiertos (API down, candidato sin score, columna vacía).
- Deuda técnica explícita (tests, accesibilidad pendiente, etc.).

# Segundo prompt:

Al hacer click en el botón de "ver proceso" debemos agregar estos requerimientos:
  - Se debe mostrar el título de la posición en la parte superior, para dar contexto
  - Añadir una flecha a la izquierda del título que permita volver al listado de posiciones
  - Deben mostrarse tantas columnas como fases haya en el proceso
  - La tarjeta de cada candidato/a debe situarse en la fase correspondiente, y debe mostrar su nombre completo y su puntuación media
  - Si es posible, debe mostrarse adecuadamente en móvil (las fases en vertical ocupando todo el ancho)

Usa esta imagen de ejemplo: AI4Devs-frontend-2603-SrII/prompts/1718804691847.jpg

# Tercer prompt:

Al ir a la posicion me lleva a una pantalla en blanco, no cumple con los requerimientos.
La ruta positions/1 en el front me sigue llevando a una pagina en blanco.
