use crate::{
    compuerta_and, compuerta_not, compuerta_or, compuerta_xor, AddressMux, Alu, AluOperation, AluResult,
    ArchivoSimulacion, Bus, BusDriver, BusSource, Clock, Cpu, ErrorNucleo, EstadoInicial, Flags,
    InterruptMode, Memory, MemoryControl, Register12, Register16, Register8, RegisterControl,
    Registers, Signal, Stack,
};

#[test]
fn logic_gates() {
    assert_eq!(compuerta_and(Signal(true), Signal(false)), Signal(false));
    assert_eq!(compuerta_or(Signal(true), Signal(false)), Signal(true));
    assert_eq!(compuerta_not(Signal(false)), Signal(true));
    assert_eq!(compuerta_xor(Signal(true), Signal(false)), Signal(true));
}

#[test]
fn clock_counts_pulses() {
    let mut clock = Clock::default();
    clock.pulso();
    clock.pulso();
    assert_eq!(clock.pulses, 2);
    assert_eq!(clock.level, Signal(false));
}

#[test]
fn memory_is_4096_words_and_reads_and_writes() {
    let mut memory = Memory::new();
    assert_eq!(memory.palabras().len(), 4096);
    memory.escribir(25, 0x1234).unwrap();
    assert_eq!(memory.leer(25).unwrap(), 0x1234);
    assert_eq!(memory.leer(0x1000), Err(ErrorNucleo::DireccionInvalida { dir: 0x1000 }));
}

#[test]
fn memory_uses_mr_and_mw_and_rejects_both() {
    let mut memory = Memory::new();
    memory.acceder(7, 0xABCD, MemoryControl {
        m_r: Signal(false), m_w: Signal(true),
    }).unwrap();
    assert_eq!(memory.acceder(7, 0, MemoryControl {
        m_r: Signal(true), m_w: Signal(false),
    }).unwrap(), Some(0xABCD));
    assert_eq!(memory.acceder(7, 1, MemoryControl {
        m_r: Signal(true), m_w: Signal(true),
    }), Err(ErrorNucleo::ConflictoMemoria));
}

#[test]
fn registers_load_clear_increment_and_keep_their_width() {
    let mut r16 = Register16::default();
    r16.aplicar(10, RegisterControl { l: true, ..Default::default() }).unwrap();
    r16.aplicar(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r16.valor(), 11);
    r16.aplicar(0, RegisterControl { c: true, ..Default::default() }).unwrap();
    assert_eq!(r16.valor(), 0);

    let mut r12 = Register12::default();
    r12.aplicar(0xFFFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r12.valor(), 0x0FFF);
    r12.aplicar(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r12.valor(), 0);

    let mut r8 = Register8::default();
    r8.aplicar(0xFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r8.valor(), 0xFF);
    r8.aplicar(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r8.valor(), 0);
}

#[test]
fn register_rejects_multiple_controls() {
    let mut register = Register16::default();
    assert_eq!(register.aplicar(10, RegisterControl {
        l: true, c: true, i: false,
    }), Err(ErrorNucleo::ControlesRegistroEnConflicto));
}

#[test]
fn flags_store_zero_or_one() {
    let mut flags = Flags::default();
    flags.e = Signal(true);
    flags.h = Signal(true);
    assert_eq!(flags.e, Signal(true));
    assert_eq!(flags.h, Signal(true));
}

#[test]
fn bus_selector_reads_each_source() {
    let mut registers = Registers::default();
    let mut memory = Memory::new();
    registers.ar.aplicar(20, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.pc.aplicar(21, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.dr.aplicar(0x1003, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ac.aplicar(0x1004, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ir.aplicar(0x1005, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.tr.aplicar(0x1006, RegisterControl { l: true, ..Default::default() }).unwrap();
    memory.escribir(20, 0x1007).unwrap();

    assert_eq!(Bus::leer(0b000, &registers, &memory).unwrap(), 0);
    assert_eq!(Bus::leer(0b001, &registers, &memory).unwrap(), 20);
    assert_eq!(Bus::leer(0b010, &registers, &memory).unwrap(), 21);
    assert_eq!(Bus::leer(0b011, &registers, &memory).unwrap(), 0x1003);
    assert_eq!(Bus::leer(0b100, &registers, &memory).unwrap(), 0x1004);
    assert_eq!(Bus::leer(0b101, &registers, &memory).unwrap(), 0x1005);
    assert_eq!(Bus::leer(0b110, &registers, &memory).unwrap(), 0x1006);
    assert_eq!(Bus::leer(0b111, &registers, &memory).unwrap(), 0x1007);
    assert!(matches!(Bus::leer(8, &registers, &memory), Err(ErrorNucleo::SelectorBusInvalido(8))));
}

#[test]
fn bus_detects_contention() {
    let drivers = [
        BusDriver { source: BusSource::Ac, value: 1, enabled: Signal(true) },
        BusDriver { source: BusSource::Dr, value: 2, enabled: Signal(true) },
    ];
    assert!(matches!(Bus::resolver(&drivers), Err(ErrorNucleo::ContencionBus { .. })));
}

#[test]
fn sp_mux_can_load_ar() {
    let mut ar = Register12::default();
    let mut sp = Register12::default();
    sp.aplicar(0x0ABC, RegisterControl { l: true, ..Default::default() }).unwrap();
    AddressMux::cargar_ar(&mut ar, 0x0123, &sp, Signal(false)).unwrap();
    assert_eq!(ar.valor(), 0x0123);
    AddressMux::cargar_ar(&mut ar, 0x0123, &sp, Signal(true)).unwrap();
    assert_eq!(ar.valor(), 0x0ABC);
}

#[test]
fn alu_and_lda_complement_and_input() {
    assert_eq!(Alu::ejecutar(AluOperation::And, 0x00FF, 0x0F0F, 0, Signal(false)).ac, 0x000F);
    assert_eq!(Alu::ejecutar(AluOperation::Lda, 0, 0x1234, 0, Signal(false)).ac, 0x1234);
    assert_eq!(Alu::ejecutar(AluOperation::Complement, 0, 0, 0, Signal(false)).ac, 0xFFFF);
    assert_eq!(Alu::ejecutar(AluOperation::Input, 0xAB00, 0, 0xCD, Signal(true)),
        AluResult { ac: 0xABCD, e: Signal(true) });
}

#[test]
fn alu_add_updates_e_when_there_is_carry() {
    assert_eq!(Alu::ejecutar(AluOperation::Add, 3, 2, 0, Signal(false)),
        AluResult { ac: 5, e: Signal(false) });
    assert_eq!(Alu::ejecutar(AluOperation::Add, 0xFFFF, 1, 0, Signal(false)),
        AluResult { ac: 0, e: Signal(true) });
}

#[test]
fn alu_rotates_bits_through_e() {
    assert_eq!(Alu::ejecutar(AluOperation::ShiftRight, 1, 0, 0, Signal(true)),
        AluResult { ac: 0x8000, e: Signal(true) });
    assert_eq!(Alu::ejecutar(AluOperation::ShiftLeft, 0x8000, 0, 0, Signal(true)),
        AluResult { ac: 1, e: Signal(true) });
}

#[test]
fn stack_saves_and_returns_values_in_reverse_order() {
    let mut memory = Memory::new();
    let mut stack = Stack::default();
    let mut ar = Register12::default();
    stack.apilar(&mut memory, &mut ar, 10).unwrap();
    stack.apilar(&mut memory, &mut ar, 20).unwrap();
    assert_eq!(stack.desapilar(&mut memory, &mut ar).unwrap(), 20);
    assert_eq!(stack.desapilar(&mut memory, &mut ar).unwrap(), 10);
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_reports_empty_and_full_conditions() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::new(0x0FFF).unwrap();
    assert_eq!(stack.desapilar(&mut memory, &mut ar), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
    stack.apilar(&mut memory, &mut ar, 1).unwrap();
    assert_eq!(stack.apilar(&mut memory, &mut ar, 2), Err(ErrorNucleo::StackOverflow {
        sp: 0x0FFF,
        stack_limit: 0x0FFF,
    }));
}

#[test]
fn default_stack_limit_allows_256_words() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::default();
    assert_eq!(stack.capacidad(), 256);
    for value in 0..256 {
        stack.apilar(&mut memory, &mut ar, value).unwrap();
    }
    assert_eq!(stack.sp(), 0x0F00);
    assert!(matches!(stack.apilar(&mut memory, &mut ar, 257), Err(ErrorNucleo::StackOverflow { .. })));
}

#[test]
fn stack_rejects_zero_limit_and_can_reset() {
    assert!(matches!(Stack::new(0), Err(ErrorNucleo::LimitePilaInvalido)));
    let mut stack = Stack::default();
    stack.reiniciar();
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_step_operations_work_for_control_unit() {
    let mut stack = Stack::default();
    assert_eq!(stack.decrementar_sp().unwrap(), 0x0FFF);
    assert_eq!(stack.incrementar_sp().unwrap(), 0x0000);
    assert_eq!(stack.incrementar_sp(), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
}

#[test]
fn cpu_executes_basic_memory_and_register_program() {
    let mut cpu = Cpu::default();
    cpu.cargar_palabras(0x000, &[0x2010, 0x1011, 0x7020, 0x3012, 0x7001])
        .unwrap();
    cpu.cargar_palabras(0x010, &[5, 7]).unwrap();

    while cpu.flags.h.0 {
        cpu.paso_instruccion().unwrap();
    }

    assert_eq!(cpu.memory.leer(0x012).unwrap(), 13);
    assert_eq!(cpu.paso_reloj(), Err(ErrorNucleo::CpuDetenida));
}

#[test]
fn cpu_supports_indirect_addressing_and_isz() {
    let mut cpu = Cpu::default();
    cpu.cargar_palabras(0x000, &[0xA010, 0x6012, 0x4004, 0x7001, 0x7800, 0x7001])
        .unwrap();
    cpu.memory.escribir(0x010, 0x0011).unwrap();
    cpu.memory.escribir(0x011, 0x0042).unwrap();
    cpu.memory.escribir(0x012, 0xFFFF).unwrap();

    while cpu.flags.h.0 {
        cpu.paso_instruccion().unwrap();
    }

    assert_eq!(cpu.registers.ac.valor(), 0x0042);
    assert_eq!(cpu.memory.leer(0x012).unwrap(), 0x0000);
}

#[test]
fn cpu_executes_stack_subroutine_and_restores_ac() {
    let mut cpu = Cpu::default();
    cpu.cargar_palabras(
        0x000,
        &[0x2010, 0xF008, 0xF001, 0x0020, 0xF004, 0x3013, 0x7001],
    )
    .unwrap();
    cpu.cargar_palabras(0x010, &[10, 3]).unwrap();
    cpu.cargar_palabras(0x020, &[0x1011, 0x3012, 0xF002]).unwrap();

    while cpu.flags.h.0 {
        cpu.paso_instruccion().unwrap();
    }

    assert_eq!(cpu.memory.leer(0x012).unwrap(), 13);
    assert_eq!(cpu.memory.leer(0x013).unwrap(), 10);
    assert_eq!(cpu.stack.sp(), 0);
}

#[test]
fn cpu_detects_stack_errors_and_invalid_opcodes() {
    let mut cpu = Cpu::new(0x0FFF, InterruptMode::Classic).unwrap();
    cpu.cargar_palabras(0x000, &[0xF008, 0xF008]).unwrap();
    cpu.paso_instruccion().unwrap();
    assert_eq!(
        cpu.paso_instruccion(),
        Err(ErrorNucleo::StackOverflow {
            sp: 0x0FFF,
            stack_limit: 0x0FFF,
        })
    );
    assert!(!cpu.flags.h.0);

    let mut cpu_inv = Cpu::default();
    cpu_inv.memory.escribir(0x000, 0x7000).unwrap();
    assert_eq!(
        cpu_inv.paso_instruccion(),
        Err(ErrorNucleo::InstruccionNoReconocida { ir: 0x7000 })
    );
}

#[test]
fn cpu_handles_io_and_both_interrupt_modes() {
    let mut classic = Cpu::new(0x0F00, InterruptMode::Classic).unwrap();
    classic.flags.fgo = Signal(false);
    classic.cargar_palabras(0x001, &[0x4020]).unwrap();
    classic.cargar_palabras(0x010, &[0xF080, 0x7800, 0x7001]).unwrap();
    classic.cargar_palabras(0x020, &[0xF800, 0xF080, 0xC000]).unwrap();
    classic.registers.pc.aplicar(0x010, RegisterControl { l: true, ..Default::default() }).unwrap();
    classic.paso_instruccion().unwrap();
    classic.cargar_entrada(0x5A).unwrap();
    classic.paso_instruccion().unwrap();
    assert!(classic.flags.r.0);
    while classic.flags.h.0 {
        classic.paso_instruccion().unwrap();
    }
    assert_eq!(classic.registers.ac.valor() & 0x00FF, 0x5A);
    assert_eq!(classic.memory.leer(0x000).unwrap(), 0x0012);

    let mut stacked = Cpu::new(0x0F00, InterruptMode::Stack).unwrap();
    stacked.flags.fgo = Signal(false);
    stacked.cargar_palabras(0x001, &[0x4020]).unwrap();
    stacked.cargar_palabras(0x010, &[0xF080, 0x7800, 0x7001]).unwrap();
    stacked.cargar_palabras(0x020, &[0xF800, 0xF080, 0xF002]).unwrap();
    stacked.registers.pc.aplicar(0x010, RegisterControl { l: true, ..Default::default() }).unwrap();
    stacked.paso_instruccion().unwrap();
    stacked.cargar_entrada(0x3C).unwrap();
    stacked.paso_instruccion().unwrap();
    assert!(stacked.flags.r.0);
    while stacked.flags.h.0 {
        stacked.paso_instruccion().unwrap();
    }
    assert_eq!(stacked.registers.ac.valor() & 0x00FF, 0x3C);
    assert_eq!(stacked.stack.sp(), 0);
}

#[test]
fn ron_persistence_roundtrip_loads_cpu_state() {
    let archivo = ArchivoSimulacion {
        circuito: None,
        estado_inicial: EstadoInicial {
            pc_inicial: 0x000,
            sp_inicial: 0x000,
            stack_limit: 0x0F00,
            interrupt_mode: InterruptMode::Classic,
            memoria: vec![(0x000, 0x2010), (0x001, 0x7001), (0x010, 0x0042)],
        },
    };
    let ron_str = archivo.a_ron_formateado().unwrap();
    let parsed = ArchivoSimulacion::desde_ron(&ron_str).unwrap();
    assert_eq!(archivo, parsed);

    let mut cpu = Cpu::desde_archivo(&parsed).unwrap();
    while cpu.flags.h.0 {
        cpu.paso_instruccion().unwrap();
    }
    assert_eq!(cpu.registers.ac.valor(), 0x0042);
}

// AutorÃ­a de diseÃ±o: Ariana Martinez y Lesly MuÃ±oz | Responsable: Lesly MuÃ±oz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 02:12:36 -05:00
