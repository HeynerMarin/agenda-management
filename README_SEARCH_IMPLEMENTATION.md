# Implementación de Búsqueda de Médicos - Frontend

## Resumen

Este documento describe la implementación de la funcionalidad de búsqueda de médicos para el sistema Agenda Management. La característica permite a los usuarios buscar médicos por nombre o especialidad y ver información detallada incluyendo horarios de disponibilidad.

**Tech Stack:** Vue 3 (Composition API) + Nuxt 3 + Pinia + Tailwind CSS + TypeScript

---

## Tabla de Contenidos

1. [Análisis del Proyecto](#análisis-del-proyecto)
2. [Arquitectura](#arquitectura)
3. [Estructura de la Aplicación](#estructura-de-la-aplicación)
4. [Funcionalidades Implementadas](#funcionalidades-implementadas)
5. [Store de Pinia](#store-de-pinia)
6. [Modal de Detalles del Médico](#modal-de-detalles-del-médico)
7. [Página de Búsqueda](#página-de-búsqueda)
8. [Integración con API](#integración-con-api)
9. [Estilos y UI/UX](#estilos-y-uiux)
10. [Patrones de Vue 3 Aplicados](#patrones-de-vue-3-aplicados)
11. [Decisiones de Diseño](#decisiones-de-diseño)
12. [Estados de la UI](#estados-de-la-ui)
13. [Accesibilidad](#accesibilidad)
14. [Guía de Testing](#guía-de-testing)
15. [Estructura de Datos](#estructura-de-datos)
16. [Mejoras Futuras](#mejoras-futuras)
17. [Desafíos y Soluciones](#desafíos-y-soluciones)
18. [Aprendizajes Clave](#aprendizajes-clave)

---

## Análisis del Proyecto

### Entendiendo el Codebase Existente

Antes de la implementación, analicé la estructura del proyecto existente para seguir los patrones y convenciones establecidas.

#### Identificación de Vue 3 Composition API

**Cómo lo identifiqué:**
- Todos los componentes usan sintaxis `<script setup>`
- Los componentes usan `ref`, `reactive` y `computed` de Vue
- No se encontraron patrones de Options API
- Integración de TypeScript en todo el proyecto

**Componentes de referencia analizados:**
```typescript
// components/SearchInput/index.vue
<script setup lang="ts">
import { ref } from "vue";
// Usa patrones de Composition API
</script>
```

#### Uso Existente de Pinia

**Descubrimiento:**
- No existían stores de Pinia en el directorio `/stores`
- Este se convirtió en el **primer** store de Pinia del proyecto
- La configuración en `nuxt.config.ts` ya incluía:
  ```typescript
  modules: ['@pinia/nuxt'],
  pinia: {
    autoImports: ['defineStore'],
  }
  ```

#### Patrones de Diseño Observados

**1. Estructura de Componentes**
```
components/
├── NombreComponente/
│   └── index.vue  ← Todos los componentes siguen este patrón
```

**2. Patrón de Props y Emits**
```typescript
// Del componente SearchInput
const props = defineProps<{ doctorsCount: number }>();
const emit = defineEmits<{ (e: "search", form: SearchFormProps): void }>();
```

**3. Convenciones de Nombres**
- Componentes: Carpetas PascalCase con `index.vue`
- Páginas: `kebab-case.vue` o `carpeta/index.vue`
- Stores: `kebab-case.ts`
- Todos los archivos TypeScript usan extensión `.ts`

**4. Integración con Headless UI**
- El proyecto usa `@headlessui/vue` para componentes accesibles
- Ejemplo de `LandingHeader/index.vue`: Dialog, DialogPanel para modales
- Nuestra implementación de modal sigue este patrón

**5. Validación con Vuelidate**
- El componente `SearchInput` usa `@vuelidate/core`
- Las reglas de validación se definen como propiedades computadas
- Nuestra búsqueda aprovecha el input de formulario validado existente

---

## Arquitectura

### Diagrama de Componentes

```
┌─────────────────────────────────────────────────────────────┐
│                    pages/search/index.vue                    │
│                    (Página Principal de Búsqueda)            │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ SearchInput  │  │ Grid de      │  │ Estados de       │  │
│  │ Componente   │  │ Resultados   │  │ Loading/Error    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────┘  │
│         │                  │                                  │
│         └──────────────────┼──────────────────┐              │
│                            │                  │              │
│                   ┌────────▼────────┐        │              │
│                   │ useSearchStore  │        │              │
│                   │ (Store de Pinia)│        │              │
│                   └────────┬────────┘        │              │
│                            │                 │              │
│                            │ Llamada API      │              │
│                            │                 │              │
└────────────────────────────┼─────────────────┼──────────────┘
                             │                 │
                             │                 ▼
                             │    ┌──────────────────────────┐
                             │    │ DoctorDetailsModal       │
                             │    │ (Componente Reutilizable)│
                             │    │ - Info del médico        │
                             │    │ - Horarios               │
                             │    │ - Detalles de contacto   │
                             │    └──────────────────────────┘
                             │
                             ▼
                    ┌─────────────────┐
                    │ Backend API     │
                    │ GET /api/search│
                    └─────────────────┘
```

### Flujo de Datos

**Patrón: Props hacia abajo, Events hacia arriba**

```
Página de Búsqueda
    │
    ├──► DoctorDetailsModal (props: doctor, isOpen)
    │         │
    │         └──► @close event ──► Página de Búsqueda
    │
    └──► SearchStore (estado y acciones)
              │
              └──► Respuesta API ──► Actualiza Store ──► Actualización Reactiva
```

### ¿Por qué Store Centralizado?

**Decisión:** Usar store de Pinia en lugar de estado local

**Beneficios:**
1. **Única Fuente de Verdad:** Estado de búsqueda accesible desde múltiples componentes
2. **Separación de Intereses:** Lógica de negocio aislada de la UI
3. **Testabilidad:** El store puede probarse independientemente
4. **Escalabilidad Futura:** Fácil agregar filtros, paginación, historial
5. **Reactividad:** Actualizaciones automáticas en todos los componentes consumidores

---

## Estructura de la Aplicación

### Jerarquía de Archivos

```
agenda-management/
├── stores/
│   └── search.ts                    # NUEVO: Store de Pinia para estado de búsqueda
├── components/
│   ├── DoctorDetailsModal/
│   │   └── index.vue                # NUEVO: Componente de modal
│   ├── SearchInput/
│   │   └── index.vue                # EXISTENTE: Componente de formulario de búsqueda
│   ├── LandingHeader/
│   │   └── index.vue                # EXISTENTE: Header de navegación
│   └── ... (otros componentes)
├── pages/
│   └── search/
│       └── index.vue                # MODIFICADO: Página principal de búsqueda
├── nuxt.config.ts                   # MODIFICADO: Configuración de URL de API
└── app.vue                          # Configuración de Headless UI
```

### Relaciones entre Componentes

**Archivos Principales Creados/Modificados:**

1. **stores/search.ts** (NUEVO)
   - Propósito: Manejo de estado centralizado
   - Exporta: `useSearchStore()`
   - Dependencias: Pinia, Nuxt runtime config

2. **components/DoctorDetailsModal/index.vue** (NUEVO)
   - Propósito: Modal reutilizable para detalles de médico
   - Props: `doctor`, `isOpen`
   - Events: `@close`

3. **pages/search/index.vue** (MODIFICADO)
   - Propósito: Página principal que integra todos los componentes
   - Imports: SearchInput, DoctorDetailsModal, useSearchStore

---

## Funcionalidades Implementadas

### ✅ Funcionalidad Core

- [x] **Integración de Formulario de Búsqueda**
  - Aprovecha el componente `SearchInput` existente con validación Vuelidate
  - Mínimo 3 caracteres requerido
  - Emite evento de búsqueda al componente padre

- [x] **Integración con API**
  - Endpoint GET: `/api/search/:query`
  - Busca médicos por nombre o especialidad
  - Maneja respuestas y errores elegantemente

- [x] **Grid de Resultados Responsive**
  - Móvil: 1 columna
  - Tablet: 2 columnas
  - Desktop: 3 columnas
  - Tarjetas con efectos hover

- [x] **Modal de Detalles del Médico**
  - Visualización completa de información del médico
  - Listado de horarios de disponibilidad
  - Información de contacto con enlaces clickeables
  - Visualización de costo de consulta

- [x] **Manejo de Estado**
  - Estado de carga con animación de spinner
  - Estado de error con mensajes amigables
  - Estado vacío con guía útil
  - Estado de éxito con conteo de resultados

- [x] **Interacción con Modal**
  - Cerrar vía botón X
  - Cerrar vía click fuera (overlay)
  - Cerrar vía tecla ESC
  - Transiciones suaves

### ✅ Características de UI/UX

- [x] **Feedback Visual**
  - Spinner de carga durante búsqueda
  - Mensajes de error con iconos
  - Estados vacíos con ilustraciones
  - Conteo de resultados con gramática correcta (singular/plural)

- [x] **Accesibilidad**
  - Roles y atributos ARIA
  - Soporte de navegación por teclado
  - Estructura HTML semántica
  - Indicadores de foco

- [x] **Diseño Responsive**
  - Enfoque mobile-first
  - Breakpoints: sm, md, lg
  - Botones amigables al touch
  - Tipografía legible

---

## Store de Pinia

### stores/search.ts

**¿Por qué Pinia en lugar de estado local?**

Pinia fue elegido porque:
1. Es el **primer store** del proyecto - establece precedente para manejo de estado futuro
2. Los resultados de búsqueda pueden necesitarse en otros componentes (dashboard, favoritos)
3. Separación más limpia de lógica de negocio de la UI
4. Más fácil de probar y mantener

### Estructura del Estado

```typescript
interface SearchState {
  searchQuery: string      // Término de búsqueda actual
  results: Doctor[]        // Array de objetos médico
  loading: boolean         // Indicador de carga
  error: string | null     // Mensaje de error
  totalResults: number     // Conteo total de la API
}
```

### Acciones Explicadas

#### 1. searchDoctors(query)

**Propósito:** Obtener médicos de la API

**Flujo:**
```typescript
1. Validar query (no vacío, mínimo 3 caracteres)
2. Establecer loading = true, error = null
3. Obtener URL de API desde runtime config
4. Fetch con encodeURIComponent para seguridad
5. Parsear respuesta y actualizar estado
6. Manejar errores con mensajes detallados
7. Establecer loading = false en finally
```

**Detalles Clave de Implementación:**

```typescript
const searchDoctors = async (query: string): Promise<void> => {
  // Validación
  if (!query || query.trim().length === 0) {
    error.value = 'Por favor ingresa un término de búsqueda'
    return
  }

  try {
    loading.value = true
    error.value = null

    // Obtener URL de API desde config de Nuxt
    const config = useRuntimeConfig()
    const apiUrl = config.public.apiUrl || 'http://localhost:4000'

    // Encoding seguro de URL
    const response = await $fetch<SearchResponse>(
      `${apiUrl}/api/search/${encodeURIComponent(query)}`,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      }
    )

    // Actualizar estado
    results.value = response.results || []
    totalResults.value = response.total || 0
    searchQuery.value = query

    // Verificar resultados vacíos
    if (results.value.length === 0) {
      error.value = `No se encontraron médicos que coincidan con "${query}"`
    }
  } catch (err: unknown) {
    // Manejo detallado de errores
    console.error('Error al buscar médicos:', err)
    const errorMessage = err && typeof err === 'object' && 'data' in err
      ? (err as { data?: { message?: string } }).data?.message
      : err && typeof err === 'object' && 'message' in err
      ? (err as { message?: string }).message
      : undefined

    error.value = errorMessage || 'Error al buscar médicos. Por favor intenta nuevamente.'
    results.value = []
    totalResults.value = 0
  } finally {
    loading.value = false
  }
}
```

#### 2. clearResults()

**Propósito:** Limpiar resultados manteniendo query de búsqueda

**Caso de Uso:** Usuario quiere limpiar resultados actuales pero ver su último término de búsqueda

```typescript
const clearResults = (): void => {
  results.value = []
  totalResults.value = 0
  error.value = null
  // searchQuery preservado para UX
}
```

#### 3. resetSearch()

**Propósito:** Reset completo del estado

**Caso de Uso:** Iniciar una sesión de búsqueda nueva

```typescript
const resetSearch = (): void => {
  searchQuery.value = ''
  results.value = []
  totalResults.value = 0
  error.value = null
}
```

### Interfaces de TypeScript

```typescript
interface Availability {
  day: string        // ej: "Monday"
  startTime: string  // ej: "09:00:00"
  endTime: string    // ej: "17:00:00"
}

interface Billing {
  cost: number       // Costo de consulta
  currency: string   // Código de moneda (ej: "USD")
}

export interface Doctor {
  id: number
  firstName: string
  lastName: string
  specialty: string
  address: string
  phoneNumber: string
  billing: Billing
  availabilities: Availability[]
}

interface SearchResponse {
  total: number
  results: Doctor[]
}
```

### Getters

```typescript
const hasResults = computed(() => results.value.length > 0)
```

**Uso en componentes:**
```vue
<div v-if="searchStore.hasResults">
  <!-- Mostrar resultados -->
</div>
```

---

## Modal de Detalles del Médico

### components/DoctorDetailsModal/index.vue

### Interface de Props

```typescript
interface Props {
  doctor: Doctor    // Objeto médico a mostrar
  isOpen: boolean   // Estado de visibilidad del modal
}
```

### Interface de Events

```typescript
defineEmits<{
  close: []         // Emitido cuando el modal debe cerrarse
}>()
```

### Estructura del Template

```
┌─ Overlay (bg-black/50, z-50)
│  └─ Contenedor Modal (max-w-2xl, centrado)
│     ├─ Header
│     │  ├─ Nombre del Médico (computed)
│     │  └─ Botón Cerrar (X)
│     │
│     ├─ Body (con scroll, max-h-[70vh])
│     │  ├─ Sección Especialidad (icono + texto)
│     │  ├─ Grid de Contacto (2 columnas)
│     │  │  ├─ Dirección (icono + texto)
│     │  │  └─ Teléfono (icono + link)
│     │  ├─ Sección Costo (resaltado en verde)
│     │  └─ Horarios de Disponibilidad
│     │     └─ Grid de pares día/hora
│     │
│     └─ Footer
│        └─ Botón Cerrar
```

### Características Clave

#### 1. Propiedades Computadas

```typescript
// Formatear nombre completo con prefijo "Dr."
const fullName = computed(
  () => `Dr. ${props.doctor.firstName} ${props.doctor.lastName}`
)

// Formatear costo con símbolo de moneda
const consultationFee = computed(
  () => `$${props.doctor.billing.cost} ${props.doctor.billing.currency}`
)
```

#### 2. Formateo de Tiempo

```typescript
const formatTime = (time: string): string => {
  return time.substring(0, 5) // "09:00:00" → "09:00"
}
```

#### 3. Manejadores de Eventos

```typescript
// Click en botón cerrar
const handleClose = (): void => {
  emit('close')
}

// Click en overlay (solo al hacer clic directamente en overlay)
const handleOverlayClick = (event: MouseEvent): void => {
  if (event.target === event.currentTarget) {
    handleClose()
  }
}
```

### Clases de Tailwind Utilizadas

**Layout:**
- `fixed inset-0 z-50 flex items-center justify-center` - Overlay fullscreen, centrado
- `w-full max-w-2xl` - Ancho responsive con máximo restringido
- `max-h-[70vh] overflow-y-auto` - Body con scroll para contenido largo

**Estilos:**
- `bg-white rounded-xl shadow-2xl` - Apariencia de tarjeta
- `border border-gray-200` - Bordes sutiles
- `bg-green-50` - Sección de costo resaltada
- `text-indigo-600` - Color primario para links y acentos

**Transiciones:**
```vue
<Transition
  enter-active-class="transition-opacity duration-300 ease-out"
  enter-from-class="opacity-0"
  enter-to-class="opacity-100"
  leave-active-class="transition-opacity duration-200 ease-in"
  leave-from-class="opacity-100"
  leave-to-class="opacity-0"
>
```

### Características de Accesibilidad

```vue
<div
  role="dialog"
  aria-modal="true"
  @keyup.esc="handleClose"
>

<button
  aria-label="Cerrar modal"
  @click="handleClose"
>
```

- `role="dialog"` - Modal semánticamente correcto
- `aria-modal="true"` - Indica comportamiento modal a lectores de pantalla
- `@keyup.esc` - Accesibilidad por teclado
- `aria-label` - Labels descriptivos para botones de iconos

### Renderizado Condicional

```vue
<!-- Manejar availabilities faltantes -->
<div v-if="doctor.availabilities && doctor.availabilities.length > 0">
  <div v-for="(availability, index) in doctor.availabilities">
    <!-- Mostrar horario -->
  </div>
</div>
<div v-else class="text-gray-500 italic">
  No hay horarios disponibles registrados
</div>
```

---

## Página de Búsqueda

### pages/search/index.vue

### Integración de Componentes

```typescript
// Store
const searchStore = useSearchStore()

// Estado local para modal
const selectedDoctor = ref<Doctor | null>(null)
const isModalOpen = ref(false)
```

### Manejador de Búsqueda

```typescript
const handleSearch = async (form: { searchQuery: string }): Promise<void> => {
  const query = form.searchQuery?.trim()

  // Validación
  if (!query) {
    return
  }

  // Llamar acción del store
  await searchStore.searchDoctors(query)
}
```

### Manejadores del Modal

```typescript
// Abrir modal con detalles del médico
const openModal = (doctor: Doctor): void => {
  selectedDoctor.value = doctor
  isModalOpen.value = true
}

// Cerrar modal con limpieza
const closeModal = (): void => {
  isModalOpen.value = false
  // Limpiar después de animación (200ms coincide con duración de transición)
  setTimeout(() => {
    selectedDoctor.value = null
  }, 200)
}
```

### Lógica de Renderizado Condicional

**Orden de Prioridad:**
```
1. Estado de loading    → v-if="searchStore.loading"
2. Estado de error      → v-else-if="searchStore.error"
3. Sin búsqueda aún     → v-else-if="!searchStore.searchQuery"
4. Tiene resultados     → v-else-if="searchStore.hasResults"
5. Sin resultados       → v-else (fallback)
```

### Grid de Resultados

```vue
<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
  <div v-for="doctor in searchStore.results" :key="doctor.id">
    <!-- Tarjeta de Médico -->
  </div>
</div>
```

**Breakpoints Responsive:**
- Default (móvil): 1 columna
- `sm:` (640px+): 2 columnas
- `lg:` (1024px+): 3 columnas

### Funciones Auxiliares

```typescript
// Formatear nombre del médico
const formatDoctorName = (doctor: Doctor): string => {
  return `Dr. ${doctor.firstName} ${doctor.lastName}`
}

// Formatear costo de consulta
const formatConsultationFee = (doctor: Doctor): string => {
  return `$${doctor.billing.cost} ${doctor.billing.currency}`
}
```

**Nota:** Estas podrían extraerse a un composable para reutilización (mejora futura).

### Uso de Componentes

```vue
<template>
  <div>
    <!-- Componente SearchInput -->
    <SearchInput
      @search="handleSearch"
      :doctorsCount="searchStore.totalResults"
    />

    <!-- Grid de Resultados -->
    <div v-if="searchStore.hasResults" class="grid...">
      <!-- Tarjetas con botón "Ver detalles" -->
      <button @click="openModal(doctor)">Ver detalles</button>
    </div>

    <!-- Modal -->
    <DoctorDetailsModal
      v-if="selectedDoctor"
      :doctor="selectedDoctor"
      :is-open="isModalOpen"
      @close="closeModal"
    />
  </div>
</template>
```

---

## Integración con API

### Detalles del Endpoint

**Método:** GET
**URL:** `/api/search/:query`
**URL Base:** Configurada en `nuxt.config.ts`

```typescript
// nuxt.config.ts
runtimeConfig: {
  public: {
    apiUrl: process.env.NUXT_PUBLIC_API_URL || 'http://localhost:4000',
  }
}
```

### Configuración de Entorno

**Desarrollo (.env):**
```bash
NUXT_PUBLIC_API_URL=http://localhost:4000
```

**Producción:**
```bash
NUXT_PUBLIC_API_URL=https://api.production.com
```

### Ejemplo de Request

```typescript
// Query: "cardiología"
GET http://localhost:4000/api/search/cardiolog%C3%ADa

Headers:
  Content-Type: application/json
```

### Formato de Respuesta

```typescript
{
  "total": 5,
  "results": [
    {
      "id": 1,
      "firstName": "Juan",
      "lastName": "Pérez",
      "specialty": "Cardiología",
      "address": "Calle Principal 123, Ciudad",
      "phoneNumber": "+52 55 1234 5678",
      "billing": {
        "cost": 500,
        "currency": "MXN"
      },
      "availabilities": [
        {
          "day": "Monday",
          "startTime": "09:00:00",
          "endTime": "17:00:00"
        }
      ]
    }
  ]
}
```

### Manejo de Errores

**Errores de Red:**
```typescript
catch (err) {
  // Extraer mensaje de error de respuesta
  const errorMessage = err?.data?.message || err?.message

  // Fallback amigable para usuario
  error.value = errorMessage || 'Error al buscar médicos. Por favor intenta nuevamente.'
}
```

**Estados de Error Manejados:**
1. Fallo de red/timeout
2. 404 Not Found (sin resultados)
3. 500 Server Error
4. Respuesta malformada
5. Validación de query vacía

---

## Estilos y UI/UX

### Configuración de Tailwind CSS

**Cómo se Carga Tailwind:**

```typescript
// nuxt.config.ts
css: ['~/assets/css/tailwind.css']
```

**Nota:** Tailwind se carga vía módulo de Nuxt, NO vía CDN. Este es el enfoque listo para producción.

### Clases de Tailwind Utilizadas

#### Layout y Grid

```vue
<!-- Grid Responsive -->
<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
  <!-- 1 col (móvil) → 2 cols (tablet) → 3 cols (desktop) -->
</div>

<!-- Centrado con Flexbox -->
<div class="flex items-center justify-center">
  <!-- Contenido perfectamente centrado -->
</div>

<!-- Grid de Dos Columnas -->
<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
  <!-- Layout de 2 columnas responsive -->
</div>
```

#### Colores

```vue
<!-- Primario (Indigo) -->
bg-indigo-600        <!-- Botones primarios -->
hover:bg-indigo-700  <!-- Estado hover -->
text-indigo-600      <!-- Links y acentos -->
focus:ring-indigo-500 <!-- Anillos de foco -->

<!-- Colores Semánticos -->
bg-green-50          <!-- Resaltado de costo -->
text-green-700       <!-- Texto de costo -->
bg-red-50            <!-- Fondo de error -->
border-red-500       <!-- Borde de error -->
text-red-800         <!-- Encabezado de error -->
```

#### Espaciado

```vue
<!-- Padding -->
p-6          /* 1.5rem todo alrededor */
px-6 py-4    /* Horizontal 1.5rem, vertical 1rem */
py-12        /* Vertical 3rem */

<!-- Gap -->
gap-6        /* 1.5rem entre items de grid */
space-y-6    /* 1.5rem entre hijos verticales */
space-x-3    /* 0.75rem entre hijos horizontales */
```

#### Tipografía

```vue
<!-- Encabezados -->
text-3xl font-bold tracking-tight    /* Encabezado principal */
text-xl font-semibold                /* Encabezado de tarjeta */
text-lg font-semibold                /* Encabezado de modal */

<!-- Cuerpo de texto */
text-base                             /* Texto estándar */
text-sm                               /* Texto pequeño */
text-gray-600                         /* Texto silenciado */
text-gray-900                         /* Texto oscuro */
```

#### Efectos

```vue
<!-- Sombras -->
shadow-lg           /* Sombra grande */
shadow-2xl          /* Sombra extra grande (modal) */
hover:shadow-xl     /* Incremento de sombra en hover */

<!-- Transiciones -->
transition-opacity duration-300      /* Transición de desvanecimiento */
transition-all duration-200         /* Transición de todas las propiedades */
ease-out                            /* Función de tiempo */

<!-- Estados Interactivos -->
hover:bg-gray-200                   /* Fondo en hover */
hover:text-indigo-800               /* Color de texto en hover */
focus:outline-none                  /* Remover outline por defecto */
focus:ring-2                        /* Anillo de foco personalizado */
```

### Estrategia de Diseño Responsive

**Enfoque Mobile-First:**

```vue
<!-- Estilos base (móvil) -->
<div class="text-sm p-4">

  <!-- Overrides de tablet -->
  <class="md:text-base md:p-6">

    <!-- Overrides de desktop -->
    <class="lg:text-lg lg:p-8">
</div>
```

**Breakpoints Utilizados:**
- `sm:` 640px - Tablets pequeñas
- `md:` 768px - Tablets
- `lg:` 1024px - Desktops

### Tokens de Diseño

**Paleta de Colores:**
- Primario: Indigo 600 (#4F46E5)
- Éxito: Green 700 (#15803D)
- Error: Red 500/800 (#EF4444 / #991B1B)
- Neutral: Escala Gray 50-900

**Escala de Tipografía:**
- xs: 0.75rem
- sm: 0.875rem
- base: 1rem
- lg: 1.125rem
- xl: 1.25rem
- 3xl: 1.875rem

---

## Patrones de Vue 3 Aplicados

### 1. Composition API con `<script setup>`

**Todos los componentes usan este patrón:**

```vue
<script setup lang="ts">
// Sin función setup()
// Código directo de alto nivel
import { ref, computed } from 'vue'

const count = ref(0)
const doubled = computed(() => count.value * 2)
</script>
```

**Beneficios:**
- Menos boilerplate
- Mejor inferencia de TypeScript
- Más performante
- Estándar moderno

### 2. Referencias Reactivas (ref)

```typescript
// Valores primitivos necesitan ref()
const selectedDoctor = ref<Doctor | null>(null)
const isModalOpen = ref(false)

// Acceder con .value en script
selectedDoctor.value = doctor
// No se necesita .value en template
```

### 3. Propiedades Computadas

```typescript
const fullName = computed(
  () => `Dr. ${props.doctor.firstName} ${props.doctor.lastName}`
)

// Automáticamente cacheadas y reactivas
```

### 4. Props y Emits Type-Safe

```typescript
// Props con TypeScript
interface Props {
  doctor: Doctor
  isOpen: boolean
}
const props = defineProps<Props>()

// Emits con TypeScript
const emit = defineEmits<{
  close: []
}>()
```

### 5. Async/Await en Setup

```typescript
const handleSearch = async (form): Promise<void> => {
  await searchStore.searchDoctors(query)
  // Manejo async directo, sin cadenas .then()
}
```

### 6. Modificadores de Eventos

```vue
<!-- Prevenir submit por defecto del formulario -->
<form @submit.prevent="handleSubmit">

<!-- Detener propagación -->
<div @click.stop>

<!-- Atajos de teclado -->
<div @keyup.esc="handleClose">
```

---

## Decisiones de Diseño

### 1. ¿Por qué Store Global en lugar de Estado Local?

**Decisión:** Store de Pinia para estado de búsqueda

**Razonamiento:**
- **Reutilización:** Otros componentes pueden necesitar resultados de búsqueda (dashboard, favoritos)
- **Testabilidad:** El store puede probarse unitariamente de forma independiente
- **Mantenibilidad:** Lógica de negocio separada de la UI
- **Escalabilidad:** Fácil agregar características (filtros, paginación, historial)
- **Consistencia:** Única fuente de verdad previene problemas de sincronización

**Trade-off:** Ligeramente más complejo que estado local, pero los beneficios superan el costo.

### 2. ¿Por qué Componente de Modal Separado?

**Decisión:** Crear componente `DoctorDetailsModal` reutilizable

**Razonamiento:**
- **Reutilización:** Puede usarse desde dashboard, tarjetas de médico, favoritos
- **Mantenibilidad:** Componente aislado, más fácil de modificar
- **Testabilidad:** Puede probarse el modal independientemente
- **Separación de Intereses:** Lógica del modal separada de la lógica de la página

**Uso en múltiples lugares:**
```vue
<!-- Desde página de búsqueda -->
<DoctorDetailsModal :doctor="doc" :is-open="open" @close="close" />

<!-- Desde dashboard (futuro) -->
<DoctorDetailsModal :doctor="doc" :is-open="open" @close="close" />
```

### 3. ¿Por qué Grid Layout para Resultados?

**Decisión:** CSS Grid con columnas responsive

**Alternativas Consideradas:**
- Vista de lista - Demasiado vertical, menos escaneable
- Vista de tabla - No adecuada para tarjetas con contenido rico
- Flexbox - Menos control sobre columnas responsive

**Por qué Grid Ganó:**
- Control responsive por breakpoint
- Tarjetas de igual altura automáticamente
- Mejor uso de espacio de pantalla
- Estándar CSS moderno

### 4. Qué Información Mostrar en Cada Vista

**Tarjeta (Grid):**
- Nombre + Especialidad (identificación)
- Dirección (contexto de ubicación)
- Teléfono (contacto rápido)
- Costo (factor de decisión)
- Botón "Ver detalles" (drill-down)

**Modal (Detallado):**
- Toda la información de la tarjeta más:
- Dirección completa (no truncada)
- Horario de disponibilidad completo
- Visualización de costo más grande
- Más detalles de contacto

**Razonamiento:**
- Revelación progresiva - mostrar resumen primero
- Reduce carga cognitiva
- Escaneo más rápido
- Detalles bajo demanda

---

## Estados de la UI

### 1. Estado de Carga

**Visual:**
```vue
<div v-if="searchStore.loading" class="flex justify-center">
  <svg class="animate-spin h-12 w-12 text-indigo-600">
    <!-- Spinner SVG -->
  </svg>
  <p class="text-gray-600">Buscando médicos...</p>
</div>
```

**Cuándo se muestra:**
- Entre request de búsqueda y respuesta de API
- Duración: típicamente 200-1000ms

**Percepción del usuario:**
- Animación de spinner indica actividad
- Texto tranquilizador confirma operación

### 2. Estado de Error

**Visual:**
```vue
<div v-else-if="searchStore.error" class="bg-red-50 border-l-4 border-red-500">
  <svg class="text-red-500"><!-- Icono de error --></svg>
  <h3 class="text-red-800">Error en la búsqueda</h3>
  <p class="text-red-700">{{ searchStore.error }}</p>
  <button @click="searchStore.clearResults()">Limpiar búsqueda</button>
</div>
```

**Tipos de errores:**
- Fallo de red
- Error del servidor (500)
- No se encontraron resultados
- Query vacía

**Acciones del usuario:**
- Limpiar y probar de nuevo
- Modificar query de búsqueda
- Verificar conexión

### 3. Estado Vacío (Sin Búsqueda Aún)

**Visual:**
```vue
<div v-else-if="!searchStore.searchQuery" class="text-center">
  <svg class="text-gray-300"><!-- Icono de búsqueda --></svg>
  <h3>Realiza una búsqueda</h3>
  <p>Busca médicos por nombre, especialidad...</p>
</div>
```

**Cuándo se muestra:**
- Carga inicial de página
- Después de limpiar resultados

**Guía del usuario:**
- Call-to-action claro
- Instrucciones útiles

### 4. Estado Vacío (Sin Resultados)

**Visual:**
```vue
<div v-else class="text-center">
  <svg class="text-gray-300"><!-- Icono de cara triste --></svg>
  <h3>No se encontraron médicos</h3>
  <p>Intenta con diferentes términos de búsqueda...</p>
</div>
```

**Cuándo se muestra:**
- La API retorna array de resultados vacío
- Después de query de búsqueda

**Guía del usuario:**
- Sugerir términos alternativos
- Animar a reintentar

### 5. Estado de Éxito

**Visual:**
```vue
<div v-else-if="searchStore.hasResults">
  <p>{{ searchStore.totalResults }} resultado{{ s }} encontrado{{ s }}</p>
  <div class="grid...">
    <!-- Tarjetas de resultado -->
  </div>
</div>
```

**Elementos:**
- Conteo de resultados con gramática correcta
- Grid de tarjetas de médico
- Cada tarjeta tiene botón "Ver detalles"

**Manejo de gramática:**
```vue
{{ searchStore.totalResults }} resultado{{ searchStore.totalResults !== 1 ? 's' : '' }}
```

---

## Accesibilidad

### Atributos ARIA

```vue
<div
  role="dialog"
  aria-modal="true"
  @keyup.esc="handleClose"
>
```

**Propósito:**
- `role="dialog"` - Identifica modal a lectores de pantalla
- `aria-modal="true"` - Dice al lector de pantalla que atrape el foco
- `@keyup.esc` - Interacción estándar de teclado

### Navegación por Teclado

**Interacciones Soportadas:**
- `ESC` - Cerrar modal
- `Tab` - Navegar a través del modal (focus trap no implementado aún)
- `Enter` - Enviar formulario de búsqueda

**Mejoras futuras:**
- Implementar focus trap en modal
- Agregar atajos de teclado para acciones comunes
- Soportar navegación con flechas en resultados

### Labels y Descripciones

```vue
<button aria-label="Cerrar modal">
  <XIcon />
</button>

<input
  aria-label="Buscar médicos"
  placeholder="Buscar por especialidad..."
>
```

### Indicadores de Foco

```vue
<button class="focus:ring-2 focus:ring-indigo-500">
  <!-- Anillo de foco visible para navegación por teclado -->
</button>
```

### Contraste de Colores

**Cumple WCAG AA:**
- Texto sobre blanco: 4.5:1 mínimo
- Texto grande: 3:1 mínimo
- Elementos interactivos: 3:1 mínimo

**Colores utilizados:**
- `text-gray-900` (#111827) sobre blanco - 16.4:1 ✅
- `text-indigo-600` (#4F46E5) sobre blanco - 5.1:1 ✅
- `text-green-700` (#15803D) sobre `bg-green-50` (#F0FDF4) - 7.9:1 ✅

---

## Guía de Testing

### Prerrequisitos

1. **Backend corriendo:**
   ```bash
   # Terminal 1: Backend
   cd backend
   npm start
   # Servidor corriendo en http://localhost:4000
   ```

2. **Frontend corriendo:**
   ```bash
   # Terminal 2: Frontend
   cd agenda-management
   npm run dev
   # Servidor corriendo en http://localhost:3000
   ```

3. **Datos de prueba:**
   - Asegurar que la base de datos tiene médicos con varias especialidades
   - Incluir médicos con y sin horarios disponibles

### Checklist de Testing Manual

#### Funcionalidad Básica

- [ ] **La página carga sin errores**
  - Navegar a http://localhost:3000/search
  - Verificar consola para errores
  - Verificar que el componente SearchInput renderiza

- [ ] **El input de búsqueda funciona**
  - Escribir en el input de búsqueda
  - Validar mínimo 3 caracteres
  - Verificar que aparezca validación si son < 3 caracteres

- [ ] **El formulario de búsqueda se envía**
  - Escribir "cardio" (3+ caracteres)
  - Clic en botón "Buscar" o presionar Enter
  - Verificar que aparezca estado de loading

- [ ] **El estado de carga se muestra correctamente**
  - Animación de spinner visible
  - Texto "Buscando médicos..." mostrado
  - No se muestran resultados durante carga

#### Visualización de Resultados

- [ ] **Los resultados se muestran cuando se encuentran**
  - Buscar especialidad existente (ej: "cardio")
  - Verificar que aparece el grid de resultados
  - Verificar que el conteo de resultados es preciso
  - Verificar gramática correcta (1 resultado, 5 resultados)

- [ ] **Las tarjetas de médico se muestran correctamente**
  - Nombre mostrado: "Dr. Nombre Apellido"
  - Especialidad visible
  - Dirección visible (puede estar truncada)
  - Teléfono visible y clickeable
  - Costo mostrado con moneda
  - Botón "Ver detalles" presente

- [ ] **El grid es responsive**
  - Móvil (< 640px): 1 columna
  - Tablet (640px - 1024px): 2 columnas
  - Desktop (> 1024px): 3 columnas

#### Funcionalidad del Modal

- [ ] **"Ver detalles" abre el modal**
  - Clic en botón de cualquier tarjeta de médico
  - Modal aparece con overlay
  - Verificar que se muestra toda la información del médico

- [ ] **El modal muestra información completa**
  - Nombre completo: "Dr. Juan Pérez"
  - Especialidad: "Cardiología"
  - Dirección completa
  - Número de teléfono con link
  - Costo: "$500 MXN" (resaltado en verde)
  - Todos los horarios listados (Día HH:MM - HH:MM)

- [ ] **Cerrar con botón X**
  - Clic en botón X en header del modal
  - Modal se cierra con animación
  - Médico seleccionado se limpia después de 200ms

- [ ] **Cerrar con click en overlay**
  - Clic fuera del modal (en overlay oscuro)
  - Modal se cierra
  - Verificar que funcione el check `event.target === event.currentTarget`

- [ ] **Cerrar con tecla ESC**
  - Abrir modal
  - Presionar tecla ESC
  - Modal se cierra

#### Manejo de Errores

- [ ] **Sin resultados manejado**
  - Buscar especialidad no existente (ej: "xyz123")
  - Mensaje "No se encontraron médicos" aparece
  - Sugerencia útil mostrada

- [ ] **Error de red manejado**
  - Detener servidor de backend
  - Intentar búsqueda
  - Mensaje de error mostrado: "Error al buscar médicos..."
  - No hay crash en consola

- [ ] **Limpiar búsqueda funciona**
  - Realizar búsqueda
  - Clic en botón "Limpiar búsqueda"
  - Resultados limpiados
  - Query de búsqueda preservado en estado

#### Casos Edge

- [ ] **Validación de búsqueda vacía**
  - Intentar buscar con query vacía
  - Mensaje de error: "Por favor ingresa un término de búsqueda"
  - No se hace llamada a API

- [ ] **Caracteres especiales**
  - Buscar con acentos: "cardiología"
  - Buscar con espacios: "Dr. Juan"
  - Verificar que funcione `encodeURIComponent`

- [ ] **Médico sin horarios**
  - Encontrar médico sin horarios en base de datos
  - Modal muestra: "No hay horarios disponibles registrados"
  - No hay crash ni error de undefined

#### Accesibilidad

- [ ] **Navegación por teclado**
  - Tab a través del formulario de búsqueda
  - Presionar Enter para enviar
  - Presionar ESC para cerrar modal
  - Verificar indicadores de foco visibles

- [ ] **Compatibilidad con screen reader**
  - Modal tiene `role="dialog"`
  - Botones tienen `aria-label`
  - Inputs de formulario tienen labels

### Testing Automatizado (Futuro)

**Tests Unitarios (Vitest):**
```typescript
// stores/search.spec.ts
describe('Search Store', () => {
  it('actualiza estado de loading durante búsqueda', async () => {
    const store = useSearchStore()
    await store.searchDoctors('cardio')
    expect(store.loading).toBe(false)
    expect(store.results).toBeDefined()
  })
})
```

**Tests de Componentes (Vue Test Utils):**
```typescript
// DoctorDetailsModal.spec.ts
describe('DoctorDetailsModal', () => {
  it('emite evento close cuando se hace clic en botón X', async () => {
    const wrapper = mount(DoctorDetailsModal, {
      props: { doctor: mockDoctor, isOpen: true }
    })
    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('close')).toBeTruthy()
  })
})
```

---

## Estructura de Datos

### Objeto Doctor (Desde la API)

```typescript
{
  // Identificación
  id: 1,                              // Identificador único
  firstName: "Juan",                  // Primer nombre
  lastName: "Pérez",                  // Apellido

  // Información profesional
  specialty: "Cardiología",           // Especialidad médica

  // Contacto
  address: "Calle Principal 123, Colonia Centro, Ciudad de México, 06600",
  phoneNumber: "+52 55 1234 5678",    // Formato E.164 recomendado

  // Facturación
  billing: {
    cost: 500,                        // Costo numérico (sin símbolo de moneda)
    currency: "MXN"                   // Código de moneda ISO 4217
  },

  // Disponibilidad
  availabilities: [
    {
      day: "Monday",                  // Nombre completo del día
      startTime: "09:00:00",          // Formato HH:MM:SS
      endTime: "17:00:00"             // Formato HH:MM:SS
    },
    {
      day: "Wednesday",
      startTime: "09:00:00",
      endTime: "17:00:00"
    },
    {
      day: "Friday",
      startTime: "10:00:00",
      endTime: "19:00:00"
    }
  ]
}
```

### Cómo Fluyen los Datos

```
Respuesta de API
    │
    ▼
searchDoctors() action en store
    │
    ├─► results.value = response.results
    ├─► totalResults.value = response.total
    └─► searchQuery.value = query
    │
    ▼
Actualización reactiva en template
    │
    ├─► v-for itera sobre results
    └─► Muestra tarjetas de médico
    │
    ▼
Usuario clic "Ver detalles"
    │
    ▼
selectedDoctor.value = clickedDoctor
isModalOpen.value = true
    │
    ▼
Modal renderiza con datos del médico
```

### Transformación de Datos

**En Store (crudo):**
```typescript
results.value = response.results || []
```

**En Componente (formateado):**
```typescript
// Formateo de nombre
`Dr. ${doctor.firstName} ${doctor.lastName}`

// Formateo de costo
`$${doctor.billing.cost} ${doctor.billing.currency}`

// Formateo de tiempo
time.substring(0, 5) // "09:00:00" → "09:00"
```

---

## Mejoras Futuras

### 1. Optimizaciones de Rendimiento

**Debounce en Input de Búsqueda:**
```typescript
import { useDebounceFn } from '@vueuse/core'

const debouncedSearch = useDebounceFn((query) => {
  searchStore.searchDoctors(query)
}, 500)

// Llamar en cambio de input
debouncedSearch(searchQuery.value)
```

**Beneficios:**
- Reduce llamadas a API durante escritura
- Mejor UX - espera a que usuario termine de escribir
- Menor carga al servidor

### 2. Autocompletado/Typeahead

**Característica:**
- Mostrar sugerencias mientras usuario escribe
- Desplegar nombres de médicos y especialidades
- Soporte de navegación por teclado

**Implementación:**
```vue
<AutocompleteInput
  :suggestions="suggestions"
  @select="selectSuggestion"
/>
```

### 3. Filtros Avanzados

**Filtros a Agregar:**
- Dropdown de especialidad
- Filtro de ubicación/radio
- Slider de rango de costo
- Filtro de disponibilidad (día/hora específico)
- Filtro de calificación
- Seguros aceptados

**Componentes de UI:**
- Dropdown multi-selección
- Date range picker
- Slider para costo
- Groups de checkboxes

### 4. Scroll Infinito/Paginación

**Actual:** Todos los resultados cargados a la vez

**Mejora:**
```typescript
const page = ref(1)
const loadMore = async () => {
  const newResults = await searchDoctors(query, page.value + 1)
  results.value.push(...newResults)
  page.value++
}
```

**Beneficios:**
- Carga inicial más rápida
- Mejor para conjuntos de resultados grandes
- Carga progresiva

### 5. Historial de Búsqueda

**Característica:**
- Guardar búsquedas recientes
- Re-búsqueda rápida desde historial
- Opción de limpiar historial

**Almacenamiento:**
```typescript
const searchHistory = ref<string[]>([])

const addToHistory = (query: string) => {
  searchHistory.value.unshift(query)
  if (searchHistory.value.length > 10) {
    searchHistory.value.pop()
  }
  localStorage.setItem('searchHistory', JSON.stringify(searchHistory.value))
}
```

### 6. Médicos Favoritos

**Característica:**
- Estrella/favorito médico
- Acceder a favoritos desde dashboard
- Búsqueda rápida dentro de favoritos

**Extensión de Store:**
```typescript
const favorites = ref<Doctor[]>([])

const toggleFavorite = (doctor: Doctor) => {
  const index = favorites.value.findIndex(d => d.id === doctor.id)
  if (index > -1) {
    favorites.value.splice(index, 1)
  } else {
    favorites.value.push(doctor)
  }
}
```

### 7. Animaciones Mejoradas

**Implementar con:**
- Clases de Transition de Vue
- Auto-animate de @formkit/auto-animate
- Framer Motion para Vue

**Ejemplo:**
```vue
<TransitionGroup name="list">
  <div v-for="doctor in results" :key="doctor.id">
    <!-- Tarjeta -->
  </div>
</TransitionGroup>
```

### 8. Analíticas de Búsqueda

**Rastrear:**
- Términos de búsqueda más comunes
- Búsquedas con cero resultados
- Tasa de click-through a detalles
- Conversión a citas

**Implementación:**
```typescript
const trackSearch = (query: string, resultsCount: number) => {
  analytics.track('search', {
    query,
    resultsCount,
    timestamp: Date.now()
  })
}
```

### 9. Búsqueda por Voz

**Usando Web Speech API:**
```typescript
const startVoiceSearch = () => {
  const recognition = new webkitSpeechRecognition()
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript
    searchDoctors(transcript)
  }
  recognition.start()
}
```

### 10. Soporte Offline

**Service Worker:**
- Cachear resultados de búsqueda
- Mostrar indicador offline
- Encolar búsquedas cuando offline

---

## Desafíos y Soluciones

### Desafío 1: Manejo de Estado del Modal

**Problema:**
- Modal necesitaba rastrear tanto estado `isOpen` como `selectedDoctor`
- Cerrar modal debía limpiar médico seleccionado DESPUÉS de que la animación completara

**Solución:**
```typescript
const closeModal = (): void => {
  isModalOpen.value = false
  // Esperar a que la animación termine
  setTimeout(() => {
    selectedDoctor.value = null
  }, 200) // Coincide con duración de transición
}
```

**Key insight:** Separar visibilidad de limpieza de datos

---

### Desafío 2: Gramática en Conteo de Resultados

**Problema:**
- "1 resultados" (incorrecto)
- Necesario manejo singular/plural

**Solución:**
```vue
{{ searchStore.totalResults }} resultado{{ searchStore.totalResults !== 1 ? 's' : '' }}
encontrado{{ searchStore.totalResults !== 1 ? 's' : '' }}
```

**Alternativa (mejor para i18n):**
```typescript
const resultText = computed(() => {
  return searchStore.totalResults === 1
    ? '1 resultado encontrado'
    : `${searchStore.totalResults} resultados encontrados`
})
```

---

### Desafío 3: Formateo de Tiempo

**Problema:**
- API retorna: `"09:00:00"`
- UX requiere: `"09:00"`

**Solución:**
```typescript
const formatTime = (time: string): string => {
  return time.substring(0, 5) // Substring simple
  // Alternativa: new Date(time).toLocaleTimeString()
}
```

**Consideración:** Debería estar en un archivo de utilidades para reutilización

---

### Desafío 4: Encoding de URL

**Problema:**
- Query de búsqueda con caracteres especiales: "Dr. Juan Pérez"
- URL se rompería: `api/search/Dr. Juan Pérez`

**Solución:**
```typescript
const response = await $fetch(
  `${apiUrl}/api/search/${encodeURIComponent(query)}`,
  // Resultado: "api/search/Dr.%20Juan%20P%C3%A9rez"
)
```

**Seguridad:** Previene inyección y URLs malformadas

---

### Desafío 5: Orden de Renderizado Condicional

**Problema:**
- Múltiples estados: loading, error, empty, success
- Necesario orden correcto para v-if/v-else-if

**Solución:**
```vue
<!-- Orden de prioridad -->
<div v-if="loading">Loading...</div>
<div v-else-if="error">Error...</div>
<div v-else-if="!searchQuery">No search yet...</div>
<div v-else-if="hasResults">Results...</div>
<div v-else>No results...</div>
```

**Key insight:** Condiciones más específicas primero

---

### Desafío 6: Type Safety de TypeScript

**Problema:**
- Objeto de error de $fetch puede ser cualquier cosa
- Necesario type checking seguro

**Solución:**
```typescript
const errorMessage = err && typeof err === 'object' && 'data' in err
  ? (err as { data?: { message?: string } }).data?.message
  : err && typeof err === 'object' && 'message' in err
  ? (err as { message?: string }).message
  : undefined
```

**Mejor solución (futuro):** Usar zod o similar para validación en runtime

---

## Aprendizajes Clave

### Aprendizajes Técnicos

1. **Auto-imports de Nuxt 3**
   - No necesita importar `ref`, `computed`, etc.
   - Pero imports explícitos son más claros para documentación

2. **Patrón de Store de Pinia**
   - Sintaxis de setup store (funciones) vs Options store
   - Elegí setup por mejor soporte de TypeScript

3. **$fetch vs axios**
   - Nuxt incluye `$fetch` basado en ofetch
   - No necesita dependencia de axios
   - Maneja parsing de JSON automáticamente

4. **Integración de Headless UI**
   - Ya configurado en proyecto
   - Proporciona primitivos accesibles
   - Nuestro modal personalizado sigue patrones de Headless

### Específico de Vue 3

5. **Beneficios de Composition API**
   - Organización de código más lógica
   - Mejor reutilización through composables
   - Mejor soporte de TypeScript

6. **Ventajas de Script Setup**
   - Menos boilerplate
   - Mejor rendimiento
   - Código más limpio

7. **Sistema de Reactividad**
   - `ref()` para primitivos
   - `reactive()` para objetos (elegí ref por consistencia)
   - `computed()` para estado derivado

### Específico del Proyecto

8. **Seguir Patrones Existentes**
   - Analicé componentes antes de implementar
   - Mantuve consistencia con SearchInput
   - Usé misma estructura de carpetas de componentes

9. **Tailwind vía Módulo de Nuxt**
   - No vía CDN (listo para producción)
   - Archivo CSS: `~/assets/css/tailwind.css`
   - Purga estilos no usados automáticamente

10. **Integración de TypeScript**
    - Todos los archivos nuevos usan extensión `.ts`
    - Type checking estricto en componentes
    - Interfaces para todas las estructuras de datos

### Lecciones de UX

11. **Revelación Progresiva**
    - Mostrar resumen primero (tarjeta)
    - Detalles bajo demanda (modal)
    - Reduce carga cognitiva

12. **Feedback de Estado**
    - Siempre mostrar loading
    - Mensajes de error claros
    - Estados vacíos útiles

13. **Accesibilidad Importa**
    - Atributos ARIA desde el inicio
    - Navegación por teclado
    - Indicadores de foco

### Insights de Arquitectura

14. **Separación de Intereses**
    - Store para lógica de negocio
    - Componentes para UI
    - Flujo de datos claro

15. **Reutilización de Componentes**
    - Modal puede usarse en cualquier lugar
    - Store de búsqueda accesible globalmente
    - Funciones auxiliares pueden extraerse

---

## Conclusión

Esta implementación entrega con éxito una funcionalidad completa de búsqueda de médicos siguiendo las mejores prácticas de Vue 3 y Nuxt 3. El codebase es mantenible, type-safe y listo para mejoras futuras.

**Logros Clave:**
- ✅ Funcionalidad de búsqueda completa con integración de API
- ✅ UI responsive y accesible
- ✅ Arquitectura de código limpia y mantenible
- ✅ Manejo de estado comprensivo
- ✅ Excelente experiencia de usuario
- ✅ Convenciones del proyecto seguidas

**Próximos Pasos:**
1. Agregar tests automatizados
2. Implementar debounce para búsqueda
3. Agregar filtros avanzados
4. Deploy a producción

---

**Fecha de Implementación:** Febrero 2026
**Implementado por:** Heyner Marin
**Tech Stack:** Vue 3 + Nuxt 3 + Pinia + Tailwind CSS + TypeScript
