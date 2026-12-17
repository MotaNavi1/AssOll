// Цвета ткани для интерактивной сцены. Первый — оригинальный бирюзовый (без перекраски).
export type Fabric = { name: string; deep: string; light: string; chip: string }

export const fabrics: Fabric[] = [
  { name: 'Бирюзовый', deep: '#06424b', light: '#38b8c2', chip: '#0f8792' },
  { name: 'Бежевый', deep: '#6b5436', light: '#ecd9b4', chip: '#cdb48c' },
  { name: 'Молочный', deep: '#a89b86', light: '#faf3e4', chip: '#efe6d4' },
  { name: 'Пудровый', deep: '#744a4f', light: '#f4c6c0', chip: '#dba5a3' },
  { name: 'Графит', deep: '#0d1118', light: '#66748d', chip: '#3a4454' },
  { name: 'Сапфир', deep: '#071a40', light: '#5a86dc', chip: '#1f3e86' },
]

export const ctl = { fabric: 0 }
