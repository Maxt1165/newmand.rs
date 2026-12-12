---
tags:
  - arquitectura
  - pila
  - stack-pointer
  - justificacion
estado: borrador
---
# Justificación de Enfoque para el Módulo de Pila (`SP`)

Fundamentos de la pila por hardware, la comparación de enfoques de implementación en la arquitectura de Morris Mano y el sustento técnico para la extensión del registro `SP` (*Stack Pointer*) en **NewMand.rs**.

 Se parte del planteamiento del docente:
* **Problema**: La arquitectura original de la computadora básica de Morris Mano carece de un puntero de pila (SP) y de un espacio de memoria dedicado al almacenamiento dinámico de datos de control. Esto limita severamente el desarrollo de software bajo los estándares de la Ingeniería Informática. 
* **Tema**: Diseño y extensión de la microarquitectura de una CPU. 
* **Título de la investigación**: Diseño, Simulación e Implementación de un Módulo de Pila (Stack) por Hardware para la Arquitectura de Morris Mano y su Impacto en la Ejecución de Subrutinas Complejas.

# Contexto 
## ¿Por qué la arquitectura de Morris Mano falla con subrutinas complejas e interrupciones?

La Computadora Básica original carece de un puntero de pila (`SP`) y de un espacio de almacenamiento dinámico para datos de control, lo que impone dos limitaciones estructurales:

- **Sobrescritura en subrutinas (`BSA`):** la instrucción `BSA` guarda la dirección de retorno (`PC`) en una única celda fija (`M[AR] ← PC`, primera palabra de la subrutina) y salta a `AR + 1`. Si una subrutina invoca a otra o se llama a sí misma (recursividad), la nueva llamada sobrescribe el retorno anterior y se pierde el camino de regreso al programa principal.

- **Bloqueo en interrupciones (`R = 1`):** al atender una interrupción, la arquitectura base guarda siempre `PC` en la dirección fija `000`, salta a `001` y desactiva nuevas interrupciones (`IEN ← 0`), precisamente porque una segunda interrupción anidada sobreescribiría la dirección `000` y los valores en curso de `AC` o `E`.

## ¿Para qué sirve una pila (*Stack*) y el registro `SP`?

Una pila es una estructura gobernada por la política **LIFO** (*Last In, First Out*), análoga a una pila de platos donde solo se inserta por la cima (`PUSH`) y se extrae el último elemento colocado (`POP`). Recomiendo revisar teoría de Estructura de Datos para comprender la lógica de funcionamiento de la pila. El registro **`SP` (*Stack Pointer*)** actúa como puntero de hardware que señala en todo momento la cima actual de la pila. 

En la CPU de Morris Mano, esos dos resuelven lo siguiente:

1. **Subrutinas anidadas y recursividad (recordar a dónde volver):**
   Ejemplo: equivale a leer un libro en la página 10, encontrar una referencia al anexo A (pág. 50) y dejar un separador en la 10; luego hallar en la pág. 50 una referencia al anexo B (pág. 80) y dejar otro separador en la 50. Al terminar la pág. 80 se regresa primero a la 50 (la última pendiente) y después a la 10. En una llamada recursiva como `factorial(3) → factorial(2) → factorial(1)`, la pila conserva cada retorno sin sobrescribir los previos:

   ```text
   Llama factorial(3) → Pila: [volver a main]                     ← SP
   Llama factorial(2) → Pila: [volver a main, volver a f3]        ← SP
   Llama factorial(1) → Pila: [volver a main, volver a f3, volver a f2] ← SP
   Termina f1 (POP)   → retorna a f2
   Termina f2 (POP)   → retorna a f3
   Termina f3 (POP)   → retorna a main (intacto)
   ```

2. **`AC` y variables locales (guardar resultados temporales sin perderlos):**
   Ejemplo: dado que Morris Mano dispone de un único registro acumulador (`AC`), si una rutina tiene `AC = 42` e invoca a otra subrutina que también opera sobre `AC`, el valor `42` se perdería. Con la pila, se ejecuta `PUSH` de `AC` antes de la llamada, la subrutina utiliza `AC` libremente y al finalizar se ejecuta `POP` para restaurar el `42` intacto (lo mismo aplica para parámetros y variables locales por llamada).

3. **Interrupciones anidadas (atender interrupciones sin perder el hilo):**
   Ejemplo: análogo a preparar una receta de cocina (programa principal) y recibir una llamada telefónica (primera interrupción): se anota el paso de la receta y se atiende; si llaman a la puerta (segunda interrupción), se anota dónde quedó la llamada y se abre; al cerrar la puerta se retoma la llamada y, al colgar, la receta. Con una pila, el procesador puede resguardar ordenadamente el estado de cada interrupción en lugar de depender de la celda única `000`.

### ¿Qué almacena la pila y cuál es la regla de equilibrio entre `PUSH` y `POP`?

En una arquitectura de 16 bits, la pila almacena de forma uniforme palabras de 16 bits que pueden representar tanto **datos** (`AC`, operandos, resultados intermedios) como **direcciones de retorno de 12 bits** (`PC` ubicado en los 12 bits menos significativos).

Dado que el hardware de almacenamiento no distingue por sí solo si una palabra en la cima es un dato o una dirección, la ejecución correcta exige simetría estricta: todo valor insertado mediante `PUSH` dentro de una subrutina debe retirarse con `POP` en orden inverso antes de ejecutar el retorno (`RET`). Si se omite retirar un dato temporal, `RET` tomaría ese dato como dirección de salto y desviaría el flujo del programa.

## ¿Qué significa «Módulo de Pila por Hardware» y qué alternativas existen?

El término **«por hardware»** contrapone la extensión microarquitectónica frente a una pila simulada *por software* (escrita manualmente en ensamblador con variables en RAM e instrucciones base como `LDA`, `STA` e `ISZ`). Implica incorporar `SP`, sus señales en la Unidad de Control, nuevas instrucciones en el ISA y detección de límites en el núcleo.

En la teoría de Morris Mano (*Computer System Architecture*, Cap. 8), existen dos alternativas válidas por hardware:

1. **Pila en Memoria (*Memory Stack*):** asigna una región de la memoria principal (`4096 × 16`) para la pila y añade un registro `SP` bidireccional de 12 bits conectado al sistema de bus y direccionamiento.
2. **Pila de Registros o Memoria Dedicada (*Register Stack*):** incorpora un banco independiente de registros o celdas exclusivo para la pila, direccionado directamente por `SP` con banderas de lleno/vacío (`FULL` / `EMPTY`).

### ¿Cuáles son las ventajas y desventajas de cada enfoque?

| Criterio                                | Pila en Memoria Principal (*Memory Stack*)                                                                       | Pila Dedicada (*Register Stack*)                                                                   |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| **Fidelidad a CPUs comerciales**        | Alta: sigue el modelo estándar de arquitecturas de propósito general (x86, ARM, RISC-V).                         | Baja: más próximo a unidades aritméticas especializadas o arquitecturas de pila acotadas.          |
| **Capacidad disponible**                | Flexible: limitada únicamente por el espacio libre de los `4096` espacios de RAM.                                | Fija: definida por el tamaño físico del banco (p. ej., `64`, `128` o `256` palabras).              |
| **Aislamiento y colisiones**            | Riesgo de invadir código o variables si no se fija un límite inferior estricto para `SP`.                        | Aislamiento total: un desbordamiento nunca sobrescribe instrucciones ni datos en RAM.              |
| **Uso del Bus Común y `AR`**            | Requiere transferir `SP` hacia `AR` (o multiplexar la dirección) y usar `M_R`/`M_W`, consumiendo más pulsos `T`. | `SP` direcciona su propio bloque sin pasar por `AR`, permitiendo operaciones con menos pulsos `T`. |
| **Complejidad de circuito**             | Reutiliza la RAM existente; añade el registro `SP` bidireccional y su lógica de control/límites.                 | Añade un bloque de almacenamiento separado, su lógica de lectura/escritura y su enlace al bus.     |
| **Detección de *Overflow / Underflow*** | Exige comparadores contra límites configurados (base y tope en RAM).                                             | Límites naturales (`0` y capacidad máxima del módulo) mediante banderas `EMPTY` y `FULL`.          |

### ¿Qué dice Morris Mano sobre ambos enfoques y cuál recomienda según el caso?

Morris Mano diferencia ambos enfoques según el propósito del procesador:

- **Recomienda *Register Stack*** para unidades especializadas o cálculos rápidos con **profundidad pequeña y acotada** (como la evaluación de expresiones en notación polaca inversa), donde prima la velocidad interna sin latencia de bus.
- **Recomienda *Memory Stack*** para **CPUs de propósito general**, programas complejos, **subrutinas profundamente anidadas, recursividad** y manejo de parámetros/variables locales, donde la profundidad requiere escalar con la memoria principal.

### ¿Qué existe ya en la literatura?

En la literatura académica y repositorios educativos (Logisim, Verilog/VHDL y simuladores básicos) ya existen los modelos teóricos de *Register Stack* y *Memory Stack* de Morris Mano y ejercicios que añaden un registro `SP` e instrucciones `PUSH`/`POP` a la Computadora Básica.

# Decisiones 
## Propuesta de nemónicos para la extensión de pila 

Se propone incorporar cuatro instrucciones uniformes de 4 caracteres, sujetas a validación de codificación binaria de 16 bits en [[core/Repertorio de Instrucciones (ISA)]] y `crates/asm`:

- `BSAS Dir` (*Branch and Save Address on Stack*): reemplaza a `BSA` en subrutinas complejas; requiere dirección de 12 bits para apilar `PC` y saltar al inicio de la subrutina.
- `RETS` (*Return from Stack*): desapila la dirección de retorno hacia `PC` sin requerir operando de dirección.
- `PSHD` (*Push Data*): apila el dato contenido en `AC` sin requerir operando de dirección.
- `POPD` (*Pop Data*): desapila el dato de la cima hacia `AC` sin requerir operando de dirección.

## ¿Cómo conectar `SP` al Bus Común y a la memoria?

Dado que la pila reside en una zona de la memoria principal, `SP` mide **12 bits** (no 16 bits, pues almacena direcciones `000`–`FFF`, mientras los datos de 16 bits de `AC` y retornos de `PC` viajan por el Bus Común hacia `M[AR]`). Al evaluar cómo enlazar `SP` con el resto del *datapath*, se analizaron cuatro alternativas:

1. **¿Por qué no reutilizar el código `000` de `S2 S1 S0`?** En Morris Mano, `000` indica «Ninguno» y permite que la ALU opere (`AC ← AC + DR`) sin que ningún registro coloque datos en el bus; asignarlo a `SP` rompería ese estado de reposo.
2. **¿Por qué no ampliar el selector del Bus Común a 4 bits (`S3 S2 S1 S0`)?** Duplicar el selector de 8 a 16 canales para conectar un solo registro adicional dejaría 7 entradas sin uso y obligaría a reemplazar los 16 multiplexores `8×1` del bus por `16×1`.
3. **¿Se puede prescindir de algún registro existente como `TR`?**  **`TR`** (*Temporary Register*) solo se emplea en el ciclo de interrupción original (`RT0..RT1`) para resguardar `PC` mientras `AR` toma `0`. Si se mantiene el ciclo de interrupción original compatible, `TR` sigue siendo necesario; solo podría omitirse (o reasignarse su código `110`) si las interrupciones pasan a apilar `PC` mediante `SP` en lugar de usar la dirección `000`.
4. **¿Cuál es la ruta de datos directa elegida para la fase inicial?** Debido a que `SP` únicamente necesita llegar al direccionamiento de memoria (nunca a `AC`, `DR`, `IR` ni `OUTR`), se adopta un **multiplexor `2×1` de 12 bits en la entrada de carga de `AR`**, controlado por una señal de 1 bit **`S_SP`** (*Selector de SP*) generada por la Unidad de Control:
   - `S_SP = 0`: `AR` se carga desde el Bus Común (operación estándar de Morris Mano).
   - `S_SP = 1`: `AR` se carga directamente desde `SP` (operaciones de pila).

Esta solución conserva intacto el Bus Común (`S2 S1 S0`) y mantiene la regla de Morris Mano de que todo acceso a memoria principal se realiza a través de `AR`.

## Umbrales de error

Para evitar que la pila corrompa instrucciones del programa o intente leer fuera del rango asignado, el núcleo debe validar dos condiciones límite antes de ejecutar cualquier escritura o lectura sobre la pila:

1. ***Stack Underflow* (pila vacía):** ocurre al ejecutar `POPD` o `RETS` cuando la pila no contiene elementos. Dado que la memoria principal abarca de `000` (`0`) a `FFF` (`4095`), la dirección conceptual `4096` (`0x1000`) no cabe en un registro de 12 bits; por ello, se adopta **`SP = 000`** como estado inicial de pila vacía. Al primer `PSHD` o `BSAS`, el decremento modular de 12 bits lleva `SP` de `000` a `FFF`, y cualquier intento de desapilar cuando `SP == 000` detiene la ejecución reportando *Stack Underflow*.
2. ***Stack Overflow* (pila llena):** ocurre al ejecutar `PSHD` o `BSAS` cuando la pila ha alcanzado su frontera inferior. La CPU no puede detectar una colisión inspeccionando el contenido de la RAM (pues `0000` es tanto el valor por defecto como un dato válido), por lo que requiere un umbral explícito de frontera inferior.

### Definición de la frontera inferior (fija configurable vs. registro dinámico)

Se evaluaron dos mecanismos para establecer la frontera inferior de la pila:

- **Límite dinámico mediante registro adicional (`SL` — *Stack Limit*):** un registro de 12 bits cargado automáticamente con la última dirección ocupada por el programa compilado (`crates/asm`), dejando libre todo el espacio restante hasta `FFF`. Aunque aprovecha el máximo de RAM, exige incorporar un registro adicional en la arquitectura de la CPU.
- **Límite por configuración con valor por defecto modificable (opción elegida):** se define un parámetro configurable en el núcleo y en el esquema `.ron` con un valor por defecto (p. ej., `0xF00`, que reserva `256` palabras en `F00..FFF`) y modificable antes de simular sin añadir un nuevo registro físico al procesador. Si `SP` alcanza ese límite e intenta apilar una palabra adicional, el núcleo detiene la simulación y reporta *Stack Overflow*.

Esta elección coincide con la literatura de Morris Mano (*Computer System Architecture*, Cap. 8) y las implementaciones académicas clásicas, donde el único registro incorporado es `SP` y la frontera de la pila se establece como una zona fija reservada (los registros límite programables como `MSPLIM`/`PSPLIM` en ARM Cortex-M o los esquemas *Base/Limit* solo se justifican en arquitecturas multitarea con protección de memoria para sistemas operativos). Al mantenerlo como parámetro configurable en el simulador, se conserva la simplicidad del *datapath* de 16 bits sin perder flexibilidad según el tamaño del programa.

## Instrucciones de pila

En el repertorio base de Morris Mano (véase [[core/Repertorio de Instrucciones (ISA)]]), las instrucciones de entrada y salida (`Fxxx`, con `CodOp = 111` e `I = 1`) ocupan únicamente los bits `B11..B6` (`F800` a `F040`), dejando libres los bits `B5..B0`. Dado que `PSHD`, `POPD` y `RETS` no requieren operando de dirección en memoria, pueden ubicarse directamente en esos bits libres sin alterar el decodificador `3×8`:

- `PSHD` → `F008` (`B3`): apila el valor de `AC`.
- `POPD` → `F004` (`B2`): desapila hacia `AC`.
- `RETS` → `F002` (`B1`): desapila la dirección de retorno hacia `PC`.

Por el contrario, `BSAS Dir` sí requiere una dirección de salto de 12 bits (`IR[11:0]`). Como las 16 combinaciones de los 4 bits superiores (`15..12`) ya están ocupadas en el formato estándar (`0..6` y `8..E` para IRM directas/indirectas, `7` para IRR y `F` para IES), se evaluaron tres alternativas de codificación para `BSAS Dir`:

| Opción | Mecanismo | Ventaja | Desventaja |
| :--- | :--- | :--- | :--- |
| **A. `F001` en 2 palabras** *(Recomendada)* | `BSAS` se codifica en `F001` (`B0`); la dirección `Dir` de 12 bits se almacena en la palabra inmediatamente siguiente (`M[PC]`). | Conserva íntegro el ISA original (incluida `BSA` para comparación experimental). | Ocupa 2 palabras en memoria y requiere 1 pulso `T` adicional para leer `Dir`. |
| **B. Reemplazar `BSA` (`5xxx`/`Dxxx`)** | El código `101` pasa a ejecutar `BSAS` en lugar de `BSA`. | Cabe en 1 sola palabra de 16 bits y mantiene el formato `I + CodOp + Dir`. | Elimina `BSA` original del mismo procesador, impidiendo compararlas en un mismo programa. |
| **C. Reasignar `Dxxx` (`1101`)** | Se destina `BSA` indirecta (`Dxxx`) exclusivamente a `BSAS Dir`. | Cabe en 1 palabra de 16 bits y conserva `BSA` directa (`5xxx`). | Rompe la convención uniforme de que `I = 1` en IRM indica direccionamiento indirecto. |

*Ejemplo de la Opción A (2 palabras):* para ejecutar `BSAS 0300` desde la dirección `100`, en `M[100]` se guarda `F001` (`BSAS`) y en `M[101]` la dirección `0300`. La CPU lee `F001`, lee `0300` avanzando `PC` a `102`, apila `102` como dirección de retorno y salta a `0300`; al terminar, `RETS` desapila `102` y continúa el programa principal.

## Subrutinas a implementar

Se mantiene intacta la ALU estándar de Morris Mano (sumador y operaciones lógicas, desplazamiento, sin agregar circuito restador ni módulo de raíz cuadrada por hardware), ya que:

- La resta binaria se resuelve directamente mediante complemento a 2 (`CMA`, `INC`, `ADD`), evitando consumir códigos adicionales del ISA de 16 bits o ampliar innecesariamente la Unidad de Control.
- Incorporar un circuito dedicado de raíz cuadrada en la ALU excede el alcance de la extensión de pila (`SP`), al menos en esta fase inicial.

En su lugar, las operaciones aritméticas compuestas se implementan por **software como subrutinas complejas** en ensamblador sobre la extensión de pila (`BSAS`, `RETS`, `PSHD`, `POPD`), sirviendo además como casos de prueba experimentales para la investigación:

1. **Resta y multiplicación** (sumas sucesivas con resguardo de contexto en pila).
2. **División entera** (restas sucesivas mediante subrutina anidada de resta).
3. **Raíz cuadrada entera** (método de restas sucesivas de impares $1, 3, 5, 7\dots$ invocando subrutinas anidadas).

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-11 20:48:36 -05:00 -->
