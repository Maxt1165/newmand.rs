export type InterruptMode = 'Classic' | 'Stack'

export type EstadoSimulacion = {
  dr: number
  ar: number
  ac: number
  ir: number
  pc: number
  tr: number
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
  interrupt_mode: InterruptMode
}

export type ErrorNucleoCode =
  | 'DireccionInvalida'
  | 'SelectorBusInvalido'
  | 'ContencionBus'
  | 'ConflictoMemoria'
  | 'ControlesRegistroEnConflicto'
  | 'LimitePilaInvalido'
  | 'StackOverflow'
  | 'StackUnderflow'
  | 'InstruccionNoReconocida'
  | 'CpuDetenida'
  | 'LecturaSinDato'
  | 'CicloCombinacional'
  | 'CircuitoInvalido'
  | 'Otro'

export type ErrorVisual = {
  code: ErrorNucleoCode
  message: string
  sp?: number
  stack_limit?: number
  address?: number
  ir?: number
  component?: string
}

function hex(value: number, digits = 3): string {
  return `${value.toString(16).toUpperCase().padStart(digits, '0')}h`
}

export function normalizeCoreError(raw: unknown): ErrorVisual {
  if (typeof raw === 'string') {
    switch (raw) {
      case 'ConflictoMemoria':
        return { code: 'ConflictoMemoria', message: 'No se puede leer y escribir la memoria al mismo tiempo.', component: 'memory' }
      case 'ControlesRegistroEnConflicto':
        return { code: 'ControlesRegistroEnConflicto', message: 'Se activó más de un control de registro a la vez.', component: 'control' }
      case 'LimitePilaInvalido':
        return { code: 'LimitePilaInvalido', message: 'El límite de la pila debe estar entre 001h y FFFh.', component: 'stack' }
      case 'CpuDetenida':
        return { code: 'CpuDetenida', message: 'La CPU está detenida (H = 0). Reinicia para volver a ejecutar.', component: 'control' }
      case 'LecturaSinDato':
        return { code: 'LecturaSinDato', message: 'La lectura de memoria no devolvió ningún dato.', component: 'memory' }
      case 'CicloCombinacional':
        return { code: 'CicloCombinacional', message: 'Ciclo combinacional detectado: una salida vuelve hacia su propia entrada.', component: undefined }
      default:
        return { code: 'Otro', message: raw }
    }
  }

  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>

    if ('StackOverflow' in obj && obj.StackOverflow && typeof obj.StackOverflow === 'object') {
      const data = obj.StackOverflow as { sp: number; stack_limit: number }
      return {
        code: 'StackOverflow',
        message: `Stack Overflow: la pila está llena (SP=${hex(data.sp)}, límite=${hex(data.stack_limit)}).`,
        sp: data.sp,
        stack_limit: data.stack_limit,
        component: 'stack',
      }
    }

    if ('StackUnderflow' in obj && obj.StackUnderflow && typeof obj.StackUnderflow === 'object') {
      const data = obj.StackUnderflow as { sp: number }
      return {
        code: 'StackUnderflow',
        message: `Stack Underflow: la pila está vacía (SP=${hex(data.sp)}).`,
        sp: data.sp,
        component: 'stack',
      }
    }

    if ('DireccionInvalida' in obj && obj.DireccionInvalida && typeof obj.DireccionInvalida === 'object') {
      const data = obj.DireccionInvalida as { dir: number }
      return {
        code: 'DireccionInvalida',
        message: `Dirección de memoria inválida: ${hex(data.dir)}.`,
        address: data.dir,
        component: 'memory',
      }
    }

    if ('InstruccionNoReconocida' in obj && obj.InstruccionNoReconocida && typeof obj.InstruccionNoReconocida === 'object') {
      const data = obj.InstruccionNoReconocida as { ir: number }
      return {
        code: 'InstruccionNoReconocida',
        message: `Instrucción no reconocida: ${hex(data.ir, 4)}.`,
        ir: data.ir,
        component: 'ir',
      }
    }

    if ('ContencionBus' in obj && obj.ContencionBus && typeof obj.ContencionBus === 'object') {
      const data = obj.ContencionBus as { sources?: string[] }
      const list = Array.isArray(data.sources) ? data.sources.join(', ') : ''
      return {
        code: 'ContencionBus',
        message: list ? `Contención de bus entre: ${list}.` : 'Varias fuentes intentan usar el bus al mismo tiempo.',
        component: 'bus',
      }
    }

    if ('SelectorBusInvalido' in obj) {
      return {
        code: 'SelectorBusInvalido',
        message: `Selector de bus inválido: ${String(obj.SelectorBusInvalido)}.`,
        component: 'bus',
      }
    }

    if ('CircuitoInvalido' in obj) {
      return {
        code: 'CircuitoInvalido',
        message: String(obj.CircuitoInvalido),
      }
    }

    if ('message' in obj && typeof obj.message === 'string') {
      return { code: 'Otro', message: obj.message }
    }
  }

  return { code: 'Otro', message: 'Error inesperado en la comunicación con el núcleo.' }
}

export const emptySnapshot: EstadoSimulacion = {
  dr: 0,
  ar: 0,
  ac: 0,
  ir: 0,
  pc: 0,
  tr: 0,
  sp: 0,
  inpr: 0,
  outr: 0,
  i: false,
  e: false,
  ien: false,
  fgi: false,
  fgo: true,
  r: false,
  h: true,
  sc: 0,
  bus_sel: 0,
  bus_val: 0,
  s_sp: false,
  mem_read: false,
  mem_write: false,
  ciclos_totales: 0,
  memoria: Array.from({ length: 4096 }, () => 0),
  stack_limit: 0x0f00,
  interrupt_mode: 'Classic',
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 11:32:00 -05:00
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:42:00 -05:00
