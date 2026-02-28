<script setup lang="ts">
import { computed } from 'vue'
import type { Doctor } from '~/stores/search'

/**
 * Props del componente
 */
interface Props {
  doctor: Doctor
  isOpen: boolean
}

const props = defineProps<Props>()

/**
 * Emits del componente
 */
const emit = defineEmits<{
  close: []
}>()

/**
 * Formatea la hora para mostrar (elimina segundos)
 * @param time - Hora en formato HH:mm:ss
 * @returns Hora en formato HH:mm
 */
const formatTime = (time: string): string => {
  return time.substring(0, 5) // Retorna HH:mm
}

/**
 * Cierra el modal
 */
const handleClose = (): void => {
  emit('close')
}

/**
 * Maneja el click en el overlay
 * @param event - Evento del click
 */
const handleOverlayClick = (event: MouseEvent): void => {
  // Solo cerrar si el click fue directamente en el overlay
  if (event.target === event.currentTarget) {
    handleClose()
  }
}

/**
 * Computed para el nombre completo del médico
 */
const fullName = computed(
  () => `Dr. ${props.doctor.firstName} ${props.doctor.lastName}`
)

/**
 * Computed para el costo formateado de la consulta
 */
const consultationFee = computed(
  () => `$${props.doctor.billing.cost} ${props.doctor.billing.currency}`
)
</script>

<template>
  <!-- Overlay oscuro con transición -->
  <Transition
    enter-active-class="transition-opacity duration-300 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      @click="handleOverlayClick"
      @keyup.esc="handleClose"
    >
      <!-- Modal con transición de escala -->
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-if="isOpen"
          class="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden"
          @click.stop
        >
          <!-- Header con botón de cerrar -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 class="text-2xl font-bold text-gray-900">
              {{ fullName }}
            </h2>
            <button
              type="button"
              class="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              @click="handleClose"
              aria-label="Cerrar modal"
            >
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- Body del modal -->
          <div class="px-6 py-6 space-y-6 max-h-[70vh] overflow-y-auto">
            <!-- Especialidad -->
            <div class="flex items-start space-x-3">
              <div class="flex-shrink-0">
                <svg class="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-500">Especialidad</p>
                <p class="text-lg font-semibold text-gray-900">{{ doctor.specialty }}</p>
              </div>
            </div>

            <!-- Información de contacto -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Dirección -->
              <div class="flex items-start space-x-3">
                <div class="flex-shrink-0">
                  <svg class="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div class="flex-1">
                  <p class="text-sm font-medium text-gray-500">Dirección</p>
                  <p class="text-base text-gray-900">{{ doctor.address }}</p>
                </div>
              </div>

              <!-- Teléfono -->
              <div class="flex items-start space-x-3">
                <div class="flex-shrink-0">
                  <svg class="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <div class="flex-1">
                  <p class="text-sm font-medium text-gray-500">Teléfono</p>
                  <a
                    :href="`tel:${doctor.phoneNumber}`"
                    class="text-base text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    {{ doctor.phoneNumber }}
                  </a>
                </div>
              </div>
            </div>

            <!-- Costo de consulta -->
            <div class="flex items-start space-x-3 bg-green-50 p-4 rounded-lg">
              <div class="flex-shrink-0">
                <svg class="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p class="text-sm font-medium text-gray-600">Costo de consulta</p>
                <p class="text-2xl font-bold text-green-700">{{ consultationFee }}</p>
              </div>
            </div>

            <!-- Horarios disponibles -->
            <div>
              <div class="flex items-center space-x-2 mb-3">
                <svg class="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 class="text-lg font-semibold text-gray-900">Horarios disponibles</h3>
              </div>

              <div v-if="doctor.availabilities && doctor.availabilities.length > 0">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div
                    v-for="(availability, index) in doctor.availabilities"
                    :key="index"
                    class="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <span class="font-medium text-gray-900">{{ availability.day }}</span>
                    <span class="text-gray-600">
                      {{ formatTime(availability.startTime) }} - {{ formatTime(availability.endTime) }}
                    </span>
                  </div>
                </div>
              </div>
              <div v-else class="text-gray-500 italic">
                No hay horarios disponibles registrados
              </div>
            </div>
          </div>

          <!-- Footer con botón de cerrar -->
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
            <button
              type="button"
              class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors duration-200 font-medium"
              @click="handleClose"
            >
              Cerrar
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
