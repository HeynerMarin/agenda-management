// stores/search.ts
import { defineStore } from 'pinia'

/**
 * Interfaz para los horarios disponibles del médico
 */
interface Availability {
  day: string
  startTime: string
  endTime: string
}

/**
 * Interfaz para la información de facturación del médico
 */
interface Billing {
  cost: number
  currency: string
}

/**
 * Interfaz para un doctor/médico
 */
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

/**
 * Interfaz para la respuesta de la API de búsqueda
 */
interface SearchResponse {
  total: number
  results: Doctor[]
}

/**
 * Store de Pinia para la funcionalidad de búsqueda de médicos
 * Maneja el estado de búsqueda, resultados, loading y errores
 */
export const useSearchStore = defineStore('search', () => {
  // State
  const searchQuery = ref<string>('')
  const results = ref<Doctor[]>([])
  const loading = ref<boolean>(false)
  const error = ref<string | null>(null)
  const totalResults = ref<number>(0)

  // Getters
  /**
   * Verifica si hay resultados disponibles
   */
  const hasResults = computed(() => results.value.length > 0)

  /**
   * Busca médicos por nombre o especialidad
   * @param query - Texto de búsqueda (nombre o especialidad)
   */
  const searchDoctors = async (query: string): Promise<void> => {
    // Validar que query no esté vacío
    if (!query || query.trim().length === 0) {
      error.value = 'Por favor ingresa un término de búsqueda'
      return
    }

    try {
      loading.value = true
      error.value = null

      // Obtener la URL de la API desde runtimeConfig
      const config = useRuntimeConfig()
      const apiUrl = config.public.apiUrl || 'http://localhost:4000'

      // Hacer fetch a la API
      const response = await $fetch<SearchResponse>(
        `${apiUrl}/api/search/${encodeURIComponent(query)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      // Actualizar resultados
      results.value = response.results || []
      totalResults.value = response.total || 0

      // Guardar la query en el estado
      searchQuery.value = query

      // Validación adicional: si no hay resultados
      if (results.value.length === 0) {
        error.value = `No se encontraron médicos que coincidan con "${query}"`
      }
    } catch (err: unknown) {
      // Manejar errores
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

  /**
   * Limpia los resultados de búsqueda
   * Mantiene searchQuery para UX del usuario
   */
  const clearResults = (): void => {
    results.value = []
    totalResults.value = 0
    error.value = null
    // No limpiamos searchQuery para mantener la UX
  }

  /**
   * Limpia completamente el estado de búsqueda
   */
  const resetSearch = (): void => {
    searchQuery.value = ''
    results.value = []
    totalResults.value = 0
    error.value = null
  }

  return {
    // State
    searchQuery,
    results,
    loading,
    error,
    totalResults,
    // Getters
    hasResults,
    // Actions
    searchDoctors,
    clearResults,
    resetSearch,
  }
})
