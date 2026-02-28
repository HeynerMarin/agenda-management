<script setup lang="ts">
import { ref } from 'vue'
import { useSearchStore } from '~/stores/search'
import DoctorDetailsModal from '~/components/DoctorDetailsModal/index.vue'

// Store de búsqueda
const searchStore = useSearchStore()

// Estado local del componente
const selectedDoctor = ref<Doctor | null>(null)
const isModalOpen = ref(false)

/**
 * Maneja el evento de búsqueda desde el SearchInput
 * @param form - Objeto con la query de búsqueda
 */
const handleSearch = async (form: { searchQuery: string }): Promise<void> => {
  const query = form.searchQuery?.trim()

  // Validar que query no esté vacío
  if (!query) {
    return
  }

  // Llamar al action del store
  await searchStore.searchDoctors(query)
}

/**
 * Abre el modal con los detalles del médico
 * @param doctor - Objeto con los datos completos del médico
 */
const openModal = (doctor: Doctor): void => {
  selectedDoctor.value = doctor
  isModalOpen.value = true
}

/**
 * Cierra el modal de detalles
 */
const closeModal = (): void => {
  isModalOpen.value = false
  // Limpiar después de la animación (200ms coincide con la duración de la transición)
  setTimeout(() => {
    selectedDoctor.value = null
  }, 200)
}

/**
 * Formatea el nombre completo del médico
 * @param doctor - Objeto del médico
 * @returns Nombre completo formateado
 */
const formatDoctorName = (doctor: Doctor): string => {
  return `Dr. ${doctor.firstName} ${doctor.lastName}`
}

/**
 * Formatea el costo de la consulta
 * @param doctor - Objeto del médico
 * @returns Costo formateado con moneda
 */
const formatConsultationFee = (doctor: Doctor): string => {
  return `$${doctor.billing.cost} ${doctor.billing.currency}`
}
</script>

<template>
  <div class="bg-gray-900 min-h-screen">
    <!-- Header -->
    <LandingHeader />

    <!-- SearchForm -->
    <SearchInput @search="handleSearch" :doctorsCount="searchStore.totalResults" />

    <!-- Search Results Section -->
    <section class="bg-white py-12">
      <div class="max-w-7xl mx-auto px-6 lg:px-8">
        <!-- Título y total de resultados -->
        <div v-if="searchStore.searchQuery" class="mb-6">
          <h2 class="text-3xl font-bold tracking-tight text-gray-900">
            Resultados de Búsqueda
          </h2>
          <p class="mt-2 text-gray-600">
            <span v-if="!searchStore.loading && !searchStore.error">
              {{ searchStore.totalResults }} resultado{{ searchStore.totalResults !== 1 ? 's' : '' }} encontrado{{ searchStore.totalResults !== 1 ? 's' : '' }}
              <span class="font-semibold">"{{ searchStore.searchQuery }}"</span>
            </span>
          </p>
        </div>

        <!-- Loading Spinner -->
        <div v-if="searchStore.loading" class="flex justify-center items-center py-16">
          <div class="flex flex-col items-center space-y-4">
            <svg
              class="animate-spin h-12 w-12 text-indigo-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <p class="text-gray-600 font-medium">Buscando médicos...</p>
          </div>
        </div>

        <!-- Error Message -->
        <div
          v-else-if="searchStore.error"
          class="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg mb-6"
        >
          <div class="flex items-start">
            <svg
              class="h-6 w-6 text-red-500 mr-3 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <h3 class="text-lg font-semibold text-red-800">
                {{ searchStore.error.includes('No se encontraron') ? 'Sin resultados' : 'Error en la búsqueda' }}
              </h3>
              <p class="mt-1 text-red-700">{{ searchStore.error }}</p>
              <button
                v-if="searchStore.searchQuery"
                @click="searchStore.clearResults()"
                class="mt-3 text-sm font-medium text-red-600 hover:text-red-800 underline"
              >
                Limpiar búsqueda
              </button>
            </div>
          </div>
        </div>

        <!-- No hay búsqueda realizada -->
        <div
          v-else-if="!searchStore.searchQuery"
          class="text-center py-16"
        >
          <svg
            class="mx-auto h-24 w-24 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <h3 class="mt-4 text-xl font-semibold text-gray-900">
            Realiza una búsqueda
          </h3>
          <p class="mt-2 text-gray-600 max-w-md mx-auto">
            Busca médicos por nombre, especialidad o utiliza el formulario de búsqueda superior.
          </p>
        </div>

        <!-- Grid de Resultados -->
        <div
          v-else-if="searchStore.hasResults"
          class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div
            v-for="doctor in searchStore.results"
            :key="doctor.id"
            class="bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
          >
            <!-- Doctor Card -->
            <div class="p-6">
              <!-- Header de la tarjeta -->
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <h3 class="text-xl font-bold text-gray-900">
                    {{ formatDoctorName(doctor) }}
                  </h3>
                  <p class="mt-1 text-indigo-600 font-medium">
                    {{ doctor.specialty }}
                  </p>
                </div>
              </div>

              <!-- Información de contacto -->
              <div class="mt-4 space-y-2">
                <!-- Dirección -->
                <div class="flex items-start space-x-2">
                  <svg class="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <p class="text-sm text-gray-600 line-clamp-2">{{ doctor.address }}</p>
                </div>

                <!-- Teléfono -->
                <div class="flex items-center space-x-2">
                  <svg class="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <a :href="`tel:${doctor.phoneNumber}`" class="text-sm text-gray-600 hover:text-indigo-600">
                    {{ doctor.phoneNumber }}
                  </a>
                </div>
              </div>

              <!-- Costo -->
              <div class="mt-4 pt-4 border-t border-gray-100">
                <div class="flex items-center justify-between">
                  <span class="text-sm text-gray-500">Costo consulta</span>
                  <span class="text-lg font-bold text-green-600">
                    {{ formatConsultationFee(doctor) }}
                  </span>
                </div>
              </div>

              <!-- Botón de detalles -->
              <button
                @click="openModal(doctor)"
                class="mt-4 w-full inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors duration-200"
              >
                <svg class="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Ver detalles
              </button>
            </div>
          </div>
        </div>

        <!-- Sin resultados (sin error) -->
        <div
          v-else
          class="text-center py-16"
        >
          <svg
            class="mx-auto h-24 w-24 text-gray-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1"
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <h3 class="mt-4 text-xl font-semibold text-gray-900">
            No se encontraron médicos
          </h3>
          <p class="mt-2 text-gray-600 max-w-md mx-auto">
            Intenta con diferentes términos de búsqueda como nombre del médico o especialidad.
          </p>
        </div>
      </div>
    </section>

    <!-- Modal de Detalles del Médico -->
    <DoctorDetailsModal
      v-if="selectedDoctor"
      :doctor="selectedDoctor"
      :is-open="isModalOpen"
      @close="closeModal"
    />
  </div>
</template>
