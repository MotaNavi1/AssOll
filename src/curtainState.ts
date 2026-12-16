// Общее состояние 3D-штор: кнопки в интерфейсе и сама сцена работают с одним объектом.
export type Fabric = { name: string; deep: string; light: string; chip: string }

export const fabrics: Fabric[] = [
  { name: 'Бирюзовый', deep: '#06424b', light: '#38b8c2', chip: '#0f8792' },
  { name: 'Бежевый', deep: '#76603f', light: '#e3cfa9', chip: '#cdb48c' },
  { name: 'Молочный', deep: '#a99c86', light: '#f6eede', chip: '#efe6d4' },
  { name: 'Пудровый', deep: '#7f5256', light: '#eebdb8', chip: '#dba5a3' },
  { name: 'Графит', deep: '#12161e', light: '#59667d', chip: '#3a4454' },
  { name: 'Сапфир', deep: '#0a1d48', light: '#4f7ad0', chip: '#1f3e86' },
]

export const ctl = {
  target: 0, // 0 — шторы сдвинуты, 1 — раздвинуты и подвязаны
  cur: 0,
  fabric: 0,
  started: false,
  startAt: 0,
  listeners: new Set<() => void>(),
  emit() { this.listeners.forEach((f) => f()) },
  setTarget(t: number) { this.target = Math.min(1, Math.max(0, t)); this.emit() },
}
