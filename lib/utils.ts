export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function formatPrice(amount: number): string {
  return amount.toFixed(2).replace('.', ',') + ' €'
}

export function getGroupTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    viaje: 'Viaje',
    familia: 'Familia',
    fiesta: 'Fiesta',
    otro: 'Grupo',
  }
  return labels[type] ?? type
}

export function getMealTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    desayuno: 'Desayuno',
    comida: 'Comida',
    cena: 'Cena',
  }
  return labels[type] ?? type
}

export function getRestrictionLabel(r: string): string {
  const labels: Record<string, string> = {
    lactosa: 'Sin lactosa',
    gluten: 'Sin gluten',
    vegano: 'Vegano',
    vegetariano: 'Vegetariano',
    'frutos-secos': 'Sin frutos secos',
    huevo: 'Sin huevo',
    marisco: 'Sin marisco',
  }
  return labels[r] ?? r
}
