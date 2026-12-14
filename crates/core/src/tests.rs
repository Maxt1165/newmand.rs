use crate::{
    gate_and, gate_not, gate_or, gate_xor, AddressMux, Alu, AluOperation, AluResult,
    ArchivoSimulacion, Bus, BusDriver, BusSource, Clock, Cpu, ErrorNucleo, EstadoInicial, Flags,
    InterruptMode, Memory, MemoryControl, Register12, Register16, Register8, RegisterControl,
    Registers, Signal, Stack,
};

#[test]
fn logic_gates() {
    assert_eq!(gate_and(Signal(true), Signal(false)), Signal(false));
    assert_eq!(gate_or(Signal(true), Signal(false)), Signal(true));
    assert_eq!(gate_not(Signal(false)), Signal(true));
    assert_eq!(gate_xor(Signal(true), Signal(false)), Signal(true));
}

#[test]
fn clock_counts_pulses() {
    let mut clock = Clock::default();
    clock.pulse();
    clock.pulse();
    assert_eq!(clock.pulses, 2);
    assert_eq!(clock.level, Signal(false));
}

#[test]
fn memory_is_4096_words_and_reads_and_writes() {
    let mut memory = Memory::new();
    assert_eq!(memory.words().len(), 4096);
    memory.write(25, 0x1234).unwrap();
    assert_eq!(memory.read(25).unwrap(), 0x1234);
    assert_eq!(memory.read(0x1000), Err(ErrorNucleo::DireccionInvalida { dir: 0x1000 }));
}

#[test]
fn memory_uses_mr_and_mw_and_rejects_both() {
    let mut memory = Memory::new();
    memory.access(7, 0xABCD, MemoryControl {
        m_r: Signal(false), m_w: Signal(true),
    }).unwrap();
    assert_eq!(memory.access(7, 0, MemoryControl {
        m_r: Signal(true), m_w: Signal(false),
    }).unwrap(), Some(0xABCD));
    assert_eq!(memory.access(7, 1, MemoryControl {
        m_r: Signal(true), m_w: Signal(true),
    }), Err(ErrorNucleo::ConflictoMemoria));
}

#[test]
fn registers_load_clear_increment_and_keep_their_width() {
    let mut r16 = Register16::default();
    r16.apply(10, RegisterControl { l: true, ..Default::default() }).unwrap();
    r16.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r16.get(), 11);
    r16.apply(0, RegisterControl { c: true, ..Default::default() }).unwrap();
    assert_eq!(r16.get(), 0);

    let mut r12 = Register12::default();
    r12.apply(0xFFFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r12.get(), 0x0FFF);
    r12.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r12.get(), 0);

    let mut r8 = Register8::default();
    r8.apply(0xFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r8.get(), 0xFF);
    r8.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r8.get(), 0);
}

#[test]
fn register_rejects_multiple_controls() {
    let mut register = Register16::default();
    assert_eq!(register.apply(10, RegisterControl {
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
    registers.ar.apply(20, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.pc.apply(21, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.dr.apply(0x1003, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ac.apply(0x1004, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ir.apply(0x1005, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.tr.apply(0x1006, RegisterControl { l: true, ..Default::default() }).unwrap();
    memory.write(20, 0x1007).unwrap();

    assert_eq!(Bus::read(0b000, &registers, &memory).unwrap(), 0);
    assert_eq!(Bus::read(0b001, &registers, &memory).unwrap(), 20);
    assert_eq!(Bus::read(0b010, &registers, &memory).unwrap(), 21);
    assert_eq!(Bus::read(0b011, &registers, &memory).unwrap(), 0x1003);
    assert_eq!(Bus::read(0b100, &registers, &memory).unwrap(), 0x1004);
    assert_eq!(Bus::read(0b101, &registers, &memory).unwrap(), 0x1005);
    assert_eq!(Bus::read(0b110, &registers, &memory).unwrap(), 0x1006);
    assert_eq!(Bus::read(0b111, &registers, &memory).unwrap(), 0x1007);
    assert!(matches!(Bus::read(8, &registers, &memory), Err(ErrorNucleo::SelectorBusInvalido(8))));
}

#[test]
fn bus_detects_contention() {
    let drivers = [
        BusDriver { source: BusSource::Ac, value: 1, enabled: Signal(true) },
        BusDriver { source: BusSource::Dr, value: 2, enabled: Signal(true) },
    ];
    assert!(matches!(Bus::resolve(&drivers), Err(ErrorNucleo::ContencionBus { .. })));
}

#[test]
fn sp_mux_can_load_ar() {
    let mut ar = Register12::default();
    let mut sp = Register12::default();
    sp.apply(0x0ABC, RegisterControl { l: true, ..Default::default() }).unwrap();
    AddressMux::load_ar(&mut ar, 0x0123, &sp, Signal(false)).unwrap();
    assert_eq!(ar.get(), 0x0123);
    AddressMux::load_ar(&mut ar, 0x0123, &sp, Signal(true)).unwrap();
    assert_eq!(ar.get(), 0x0ABC);
}

#[test]
fn alu_and_lda_complement_and_input() {
    assert_eq!(Alu::execute(AluOperation::And, 0x00FF, 0x0F0F, 0, Signal(false)).ac, 0x000F);
    assert_eq!(Alu::execute(AluOperation::Lda, 0, 0x1234, 0, Signal(false)).ac, 0x1234);
    assert_eq!(Alu::execute(AluOperation::Complement, 0, 0, 0, Signal(false)).ac, 0xFFFF);
    assert_eq!(Alu::execute(AluOperation::Input, 0xAB00, 0, 0xCD, Signal(true)),
        AluResult { ac: 0xABCD, e: Signal(true) });
}

#[test]
fn alu_add_updates_e_when_there_is_carry() {
    assert_eq!(Alu::execute(AluOperation::Add, 3, 2, 0, Signal(false)),
        AluResult { ac: 5, e: Signal(false) });
    assert_eq!(Alu::execute(AluOperation::Add, 0xFFFF, 1, 0, Signal(false)),
        AluResult { ac: 0, e: Signal(true) });
}

#[test]
fn alu_rotates_bits_through_e() {
    assert_eq!(Alu::execute(AluOperation::ShiftRight, 1, 0, 0, Signal(true)),
        AluResult { ac: 0x8000, e: Signal(true) });
    assert_eq!(Alu::execute(AluOperation::ShiftLeft, 0x8000, 0, 0, Signal(true)),
        AluResult { ac: 1, e: Signal(true) });
}

#[test]
fn stack_saves_and_returns_values_in_reverse_order() {
    let mut memory = Memory::new();
    let mut stack = Stack::default();
    let mut ar = Register12::default();
    stack.push(&mut memory, &mut ar, 10).unwrap();
    stack.push(&mut memory, &mut ar, 20).unwrap();
    assert_eq!(stack.pop(&mut memory, &mut ar).unwrap(), 20);
    assert_eq!(stack.pop(&mut memory, &mut ar).unwrap(), 10);
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_reports_empty_and_full_conditions() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::new(0x0FFF).unwrap();
    assert_eq!(stack.pop(&mut memory, &mut ar), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
    stack.push(&mut memory, &mut ar, 1).unwrap();
    assert_eq!(stack.push(&mut memory, &mut ar, 2), Err(ErrorNucleo::StackOverflow {
        sp: 0x0FFF,
        stack_limit: 0x0FFF,
    }));
}

#[test]
fn default_stack_limit_allows_256_words() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::default();
    assert_eq!(stack.capacity(), 256);
    for value in 0..256 {
        stack.push(&mut memory, &mut ar, value).unwrap();
    }
    assert_eq!(stack.sp(), 0x0F00);
    assert!(matches!(stack.push(&mut memory, &mut ar, 257), Err(ErrorNucleo::StackOverflow { .. })));
}

#[test]
fn stack_rejects_zero_limit_and_can_reset() {
    assert!(matches!(Stack::new(0), Err(ErrorNucleo::LimitePilaInvalido)));
    let mut stack = Stack::default();
    stack.reset();
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_step_operations_work_for_control_unit() {
    let mut stack = Stack::default();
    assert_eq!(stack.dec_sp().unwrap(), 0x0FFF);
    assert_eq!(stack.inc_sp().unwrap(), 0x0000);
    assert_eq!(stack.inc_sp(), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
}

#[test]
fn cpu_executes_basic_memory_and_register_program() {
    let mut cpu = Cpu::default();
    cpu.load_words(0x000, &[0x2010, 0x1011, 0x7020, 0x3012, 0x7001])
        .unwrap();
    cpu.load_words(0x010, &[5, 7]).unwrap();

    while cpu.flags.h.0 {
        cpu.step_instruction().unwrap();
    }

    assert_eq!(cpu.memory.read(0x012).unwrap(), 13);
    assert_eq!(cpu.step_clock(), Err(ErrorNucleo::CpuDetenida));
}

#[test]
fn cpu_supports_indirect_addressing_and_isz() {
    let mut cpu = Cpu::default();
    cpu.load_words(0x000, &[0xA010, 0x6012, 0x4004, 0x7001, 0x7800, 0x7001])
        .unwrap();
    cpu.memory.write(0x010, 0x0011).unwrap();
    cpu.memory.write(0x011, 0x0042).unwrap();
    cpu.memory.write(0x012, 0xFFFF).unwrap();

    while cpu.flags.h.0 {
        cpu.step_instruction().unwrap();
    }

    assert_eq!(cpu.registers.ac.get(), 0x0042);
    assert_eq!(cpu.memory.read(0x012).unwrap(), 0x0000);
}

#[test]
fn cpu_executes_stack_subroutine_and_restores_ac() {
    let mut cpu = Cpu::default();
    cpu.load_words(
        0x000,
        &[0x2010, 0xF008, 0xF001, 0x0020, 0xF004, 0x3013, 0x7001],
    )
    .unwrap();
    cpu.load_words(0x010, &[10, 3]).unwrap();
    cpu.load_words(0x020, &[0x1011, 0x3012, 0xF002]).unwrap();

    while cpu.flags.h.0 {
        cpu.step_instruction().unwrap();
    }

    assert_eq!(cpu.memory.read(0x012).unwrap(), 13);
    assert_eq!(cpu.memory.read(0x013).unwrap(), 10);
    assert_eq!(cpu.stack.sp(), 0);
}

#[test]
fn cpu_detects_stack_errors_and_invalid_opcodes() {
    let mut cpu = Cpu::new(0x0FFF, InterruptMode::Classic).unwrap();
    cpu.load_words(0x000, &[0xF008, 0xF008]).unwrap();
    cpu.step_instruction().unwrap();
    assert_eq!(
        cpu.step_instruction(),
        Err(ErrorNucleo::StackOverflow {
            sp: 0x0FFF,
            stack_limit: 0x0FFF,
        })
    );
    assert!(!cpu.flags.h.0);

    let mut cpu_inv = Cpu::default();
    cpu_inv.memory.write(0x000, 0x7000).unwrap();
    assert_eq!(
        cpu_inv.step_instruction(),
        Err(ErrorNucleo::InstruccionNoReconocida { ir: 0x7000 })
    );
}

#[test]
fn cpu_handles_io_and_both_interrupt_modes() {
    let mut classic = Cpu::new(0x0F00, InterruptMode::Classic).unwrap();
    classic.flags.fgo = Signal(false);
    classic.load_words(0x001, &[0x4020]).unwrap();
    classic.load_words(0x010, &[0xF080, 0x7800, 0x7001]).unwrap();
    classic.load_words(0x020, &[0xF800, 0xF080, 0xC000]).unwrap();
    classic.registers.pc.apply(0x010, RegisterControl { l: true, ..Default::default() }).unwrap();
    classic.step_instruction().unwrap();
    classic.set_input(0x5A).unwrap();
    classic.step_instruction().unwrap();
    assert!(classic.flags.r.0);
    while classic.flags.h.0 {
        classic.step_instruction().unwrap();
    }
    assert_eq!(classic.registers.ac.get() & 0x00FF, 0x5A);
    assert_eq!(classic.memory.read(0x000).unwrap(), 0x0012);

    let mut stacked = Cpu::new(0x0F00, InterruptMode::Stack).unwrap();
    stacked.flags.fgo = Signal(false);
    stacked.load_words(0x001, &[0x4020]).unwrap();
    stacked.load_words(0x010, &[0xF080, 0x7800, 0x7001]).unwrap();
    stacked.load_words(0x020, &[0xF800, 0xF080, 0xF002]).unwrap();
    stacked.registers.pc.apply(0x010, RegisterControl { l: true, ..Default::default() }).unwrap();
    stacked.step_instruction().unwrap();
    stacked.set_input(0x3C).unwrap();
    stacked.step_instruction().unwrap();
    assert!(stacked.flags.r.0);
    while stacked.flags.h.0 {
        stacked.step_instruction().unwrap();
    }
    assert_eq!(stacked.registers.ac.get() & 0x00FF, 0x3C);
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
    let ron_str = archivo.to_ron_pretty().unwrap();
    let parsed = ArchivoSimulacion::from_ron_str(&ron_str).unwrap();
    assert_eq!(archivo, parsed);

    let mut cpu = Cpu::from_archivo(&parsed).unwrap();
    while cpu.flags.h.0 {
        cpu.step_instruction().unwrap();
    }
    assert_eq!(cpu.registers.ac.get(), 0x0042);
}

// Autoría de diseño: Ariana Martinez y Lesly Muñoz | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 02:12:36 -05:00
