// Refleja los campos descritos en docs/VaultMand/core/inicio.md.
// La forma exacta debe confirmarse cuando 1B implemente el tipo Rust serializable.
export type EstadoSimulacion = {
  dr: number
  ac: number
  ir: number
  tr: number
  ar: number
  pc: number
  sp: number
  inpr: number
  outr: number
  i: boolean
  e: boolean
  ien: boolean
  fgi: boolean
  fgo: boolean
  r: boolean
  h: boolean
  sc: number
  bus_sel: number
  bus_val: number
  s_sp: boolean
  mem_read: boolean
  mem_write: boolean
  ciclos_totales: number
  memoria: number[]
  stack_limit: number
}

// Tauri puede serializar enums de errores con distintas representaciones.
// Esta es la forma normalizada que los componentes visuales esperan recibir.
export type ErrorVisual = {
  code: 'StackOverflow' | 'StackUnderflow' | 'ContencionBus' | 'DireccionInvalida' | 'InstruccionNoReconocida' | 'CpuDetenida' | 'Otro'
  message: string
  sp?: number
  stack_limit?: number
  address?: number
  ir?: number
  component?: string
}

export const demoSnapshot: EstadoSimulacion = {
  dr: 7, ac: 7, ir: 0x2020, tr: 0, ar: 0x020, pc: 0x101, sp: 0,
  inpr: 0, outr: 0, i: false, e: false, ien: false, fgi: false,
  fgo: true, r: false, h: true, sc: 1, bus_sel: 7, bus_val: 7,
  s_sp: false, mem_read: true, mem_write: false, ciclos_totales: 5,
  memoria: Array.from({ length: 4096 }, (_, address) => address === 0x020 ? 7 : address === 0x100 ? 0x2020 : 0),
  stack_limit: 0xF00,
}
