# Catálogo de minijuegos — Especificación para desarrollo

**Versión:** 1.0  
**Idioma de producto:** español (España)  
**Objetivo:** implementar una colección de minijuegos de lógica y habilidad, con partidas cortas, controles simples, generación/repetición de retos y una identidad visual compartida.

---

## 1. Criterios de priorización

Los juegos están ordenados según una valoración cualitativa de:

1. **Rejugabilidad:** capacidad de generar partidas diferentes de forma indefinida.
2. **Enganche:** claridad del objetivo, ritmo, feedback y deseo de superar la marca anterior.
3. **Variedad:** posibilidades de introducir niveles, tableros, reglas, dificultades y modos.
4. **Coste/claridad de implementación:** se considera, pero no prevalece sobre la diversión.

El orden es una recomendación de producto, no una medida objetiva. Conviene validar cada juego con prototipos breves y pruebas con jugadores.

## 2. Principios comunes de implementación

Todos los minijuegos deben integrarse en una misma plataforma y respetar estas convenciones:

### 2.1. Bucle de juego

- Mostrar el objetivo y las reglas esenciales antes de empezar, en una explicación de una o dos frases.
- Permitir comenzar una partida rápidamente.
- Dar feedback inmediato a cada acción: animación, sonido opcional, cambio visual o mensaje breve.
- Al terminar, mostrar resultado, puntuación, récord personal y acciones **Reintentar** y **Volver al catálogo**.
- Evitar pantallas intermedias innecesarias.

### 2.2. Modos y progresión

Siempre que la mecánica lo permita, incluir:

- **Partida rápida:** reto generado automáticamente.
- **Diario:** el mismo reto para todos los jugadores durante un día, con semilla fija.
- **Niveles:** retos preparados o generados con dificultad creciente.
- **Sin límite / supervivencia:** jugar hasta fallar o quedarse sin movimientos.
- **Récords:** mejor puntuación, menor tiempo, menor número de movimientos u otra métrica apropiada.

No todos los modos son adecuados para todos los juegos. No deben añadirse modos artificiales que perjudiquen la mecánica.

### 2.3. Generación y calidad de retos

- Usar generación procedural cuando sea posible, con una **semilla** reproducible.
- Comprobar automáticamente que cada reto generado es válido y tiene solución, salvo en modos expresamente abiertos.
- Evitar retos triviales, ambiguos o con soluciones imposibles.
- Para niveles de lógica, controlar la dificultad por tamaño, número de restricciones, longitud de solución y cantidad de decisiones relevantes.
- Permitir reiniciar el reto actual sin cambiarlo y generar uno nuevo cuando el jugador lo solicite.

### 2.4. Accesibilidad y usabilidad

- Controles táctiles y ratón; teclado cuando resulte natural.
- Objetivos táctiles cómodos, contraste suficiente y texto legible.
- No depender exclusivamente del color: acompañar colores con símbolos, patrones o etiquetas cuando sea necesario.
- Ofrecer deshacer cuando no rompa el reto ni la puntuación competitiva.
- Incluir pausa en juegos contrarreloj cuando el modo lo permita.
- Guardar el estado de una partida en curso si el entorno lo permite.

### 2.5. Datos comunes

Cada juego debería registrar, como mínimo:

- `game_id`
- `mode`
- `seed` o identificador de reto
- `started_at` y `completed_at`
- `result` (victoria, derrota, abandono)
- `score`
- `duration_seconds`
- `moves` cuando aplique
- `difficulty`
- `hints_used`
- `best_result` actualizado por modo

---

# 3. Juegos ordenados por potencial de rejugabilidad

## 1. Sort — Clasificación de líquidos

**Prioridad de desarrollo:** muy alta  
**Género:** lógica, clasificación y planificación  
**Duración objetivo:** 30 segundos a 3 minutos  
**Control principal:** tocar un tubo y después otro

### Objetivo

Separar líquidos de distintos colores en tubos. La partida se completa cuando cada tubo contiene líquido de un único color o está vacío.

### Reglas

1. El tablero contiene varios tubos y líquidos divididos en segmentos de igual capacidad.
2. Cada tubo tiene una capacidad máxima.
3. El jugador selecciona un tubo de origen y otro de destino.
4. Solo se puede verter líquido si el tubo de destino tiene espacio y está vacío o su segmento superior es del mismo color que el líquido que se vierte.
5. Se vierte el bloque continuo superior del mismo color, hasta donde permita la capacidad del tubo de destino.
6. La victoria se produce cuando todos los colores están correctamente agrupados.

### Variantes

- Número de colores y tubos.
- Capacidad de los tubos.
- Tubos vacíos disponibles.
- Tubos bloqueados que se desbloquean al cumplir una condición.
- Movimientos limitados.
- Reto contrarreloj.
- Tubos opacos o parcialmente ocultos, solo en niveles avanzados.
- Modo relajado sin límite de movimientos.

### Generación procedural

Crear una configuración resuelta y aplicar una secuencia controlada de movimientos legales para mezclarla. Rechazar configuraciones que se resuelvan de forma trivial o que no tengan una solución válida. Guardar la semilla para reproducir el reto.

### Puntuación

Puntuar principalmente por movimientos y, de forma secundaria, por tiempo. Comparar con una solución de referencia o con un umbral de movimientos para asignar estrellas.

### Casos límite

- No permitir verter un tubo sobre sí mismo.
- No permitir movimientos que no transfieran líquido.
- Detectar victoria después de cada movimiento.
- Definir con claridad si un tubo completo de un solo color cuenta como resuelto aunque no esté lleno.

---

## 2. Tetris — Encaje de piezas

**Prioridad de desarrollo:** muy alta  
**Género:** habilidad espacial y puzle arcade  
**Duración objetivo:** 1 a 10 minutos  
**Control principal:** mover, girar y dejar caer piezas

### Objetivo

Encajar piezas geométricas que caen desde la parte superior para completar líneas horizontales y evitar que las piezas alcancen la parte superior del tablero.

### Reglas

1. El tablero es una cuadrícula rectangular.
2. Las piezas están formadas por cuatro bloques, siguiendo las siete formas clásicas.
3. El jugador puede mover la pieza horizontalmente, girarla y acelerar su caída.
4. Una pieza se fija cuando toca el suelo o una pieza ya fijada.
5. Una línea horizontal completa desaparece y las filas superiores bajan.
6. La partida termina cuando una nueva pieza no puede entrar en el tablero.

### Variantes

- Velocidad progresiva.
- Modo sprint: completar un número de líneas lo más rápido posible.
- Modo 40 líneas.
- Modo supervivencia.
- Tableros de anchura o altura distinta.
- Retos con piezas o zonas bloqueadas.
- Objetivos de puntuación o de líneas consecutivas.

### Puntuación

Puntos por líneas eliminadas, con bonificaciones por eliminar varias líneas simultáneamente y por mantener rachas. Registrar nivel, líneas y tiempo.

### Requisitos importantes

- Implementar colisiones y rotaciones de forma consistente.
- Mostrar la siguiente pieza y, opcionalmente, una sombra de la posición de caída.
- Incluir pausa, reinicio y controles configurables.
- Si se usa una mecánica inspirada en Tetris, crear arte, sonidos y presentación originales; no reutilizar marcas ni recursos protegidos.

---

## 3. Flow Free — Conectar parejas de colores

**Prioridad de desarrollo:** muy alta  
**Género:** lógica espacial  
**Duración objetivo:** 30 segundos a 3 minutos  
**Control principal:** arrastrar desde un punto hasta su pareja

### Objetivo

Conectar cada pareja de puntos del mismo color mediante caminos que no se crucen. En el modo clásico, todos los cuadros del tablero deben quedar ocupados por caminos.

### Reglas

1. El tablero es una cuadrícula.
2. Cada color aparece en dos posiciones: origen y destino.
3. El jugador arrastra desde un punto y construye un camino por casillas adyacentes, horizontal o verticalmente.
4. Los caminos no pueden cruzarse ni ocupar una casilla de otro camino.
5. Un camino se completa al alcanzar el punto del mismo color.
6. En el modo de cobertura total, todas las casillas deben pertenecer a un camino para ganar.

### Variantes

- Diferentes tamaños de cuadrícula.
- Más o menos parejas de puntos.
- Modo cobertura total y modo sin cobertura total.
- Retos con tiempo.
- Retos con límite de movimientos.
- Tableros con obstáculos.
- Paquetes diarios y colecciones de niveles.

### Generación procedural

Generar caminos válidos sobre una cuadrícula y colocar sus extremos como puntos iniciales. Después, ocultar los caminos y comprobar que el tablero generado tiene solución. Para niveles más exigentes, buscar configuraciones con pocas soluciones o con rutas más largas.

### Puntuación

Menor tiempo y menor número de movimientos. En niveles de cobertura total, completar el tablero es requisito de victoria.

### Casos límite

- Permitir corregir o borrar un camino antes de terminar.
- Definir si arrastrar sobre el mismo camino lo modifica o lo elimina.
- Evitar que un gesto táctil accidental complete una ruta no deseada.
- Mostrar claramente qué caminos están terminados.

---

## 4. Connect — Puzle de una línea

**Prioridad de desarrollo:** alta  
**Género:** lógica espacial y trazado  
**Duración objetivo:** 15 segundos a 2 minutos  
**Control principal:** arrastrar o tocar vértices

### Diferenciación respecto a Flow Free

Este juego no debe ser otra versión de conectar parejas de colores. Su identidad será completar una figura o red mediante un único trazo continuo.

### Objetivo

Dibujar una figura recorriendo todas las líneas requeridas sin levantar el dedo y sin repetir segmentos, salvo que un nivel indique otra regla.

### Reglas

1. El tablero muestra vértices conectados por segmentos.
2. El jugador comienza en un vértice y recorre segmentos adyacentes.
3. Cada segmento obligatorio debe recorrerse exactamente una vez.
4. El trazo debe ser continuo: no se puede saltar a un vértice no conectado.
5. El reto se completa cuando se han recorrido todos los segmentos requeridos.

### Variantes

- Figuras que requieren empezar o terminar en un vértice concreto.
- Figuras cerradas.
- Segmentos que se deben recorrer dos veces.
- Vértices bloqueados o puntos de paso obligatorios.
- Retos de simetría.
- Modo libre para dibujar figuras.
- Retos diarios.

### Generación procedural

Generar grafos con solución conocida. Para el modo de un solo trazo sin repetir segmentos, usar grafos eulerianos o semieulerianos y verificar sus condiciones. Guardar la solución para comprobar la validez.

### Puntuación

Completar con el menor tiempo y sin errores. En modo competitivo, contar intentos fallidos.

---

## 5. Cifras y Letras — Reto de números y palabras

**Prioridad de desarrollo:** alta  
**Género:** cálculo mental y vocabulario  
**Duración objetivo:** rondas de 30 a 60 segundos  
**Control principal:** seleccionar números y operaciones o escribir una palabra

### Objetivo

Ofrecer dos pruebas independientes inspiradas en el formato de cifras y letras: alcanzar un objetivo numérico con operaciones y formar la palabra más larga posible con letras disponibles.

### Modalidad Cifras

1. Mostrar seis números, que pueden incluir números pequeños repetidos y números grandes seleccionados de un conjunto definido.
2. Mostrar un objetivo numérico dentro de un rango configurable.
3. El jugador puede usar cada cifra como máximo una vez.
4. Operaciones permitidas: suma, resta, multiplicación y división.
5. Cada operación debe producir un resultado válido; evitar divisiones no exactas si el modo elegido exige enteros.
6. El jugador puede usar todas o solo algunas cifras.
7. Gana la solución exacta; si no es posible o no se encuentra, gana la aproximación más cercana.

**Interfaz recomendada:** seleccionar dos números, elegir una operación y devolver el resultado al conjunto de números disponibles. También se puede permitir construir una expresión directamente.

### Modalidad Letras

1. Generar un conjunto de letras, con distribución configurable de vocales y consonantes.
2. El jugador debe construir una palabra usando únicamente esas letras y sin usar ninguna más veces de las que aparece.
3. La palabra debe validarse contra un diccionario en español.
4. La puntuación depende de la longitud de la palabra y de su validez.
5. Aceptar tildes y normalizar mayúsculas/minúsculas; definir tratamiento de la ñ como letra distinta de n.

### Variantes

- Cifras, letras o partida mixta.
- Tiempo por ronda.
- Rondas encadenadas.
- Objetivos fáciles, medios y difíciles.
- Reto diario idéntico para todos.
- Modo entrenamiento sin tiempo.
- Modo competitivo por puntuación total.

### Generación y validación

- Para cifras, generar los números y el objetivo, y calcular si existe solución exacta. Si no existe, determinar la distancia mínima alcanzable.
- Para letras, generar conjuntos a partir de frecuencias de letras del español y validar con un diccionario con licencia adecuada.
- No inventar palabras ni aceptar palabras fuera del diccionario configurado.
- Documentar la fuente, licencia y versión del diccionario.

### Puntuación sugerida

- Cifras: puntuación alta por resultado exacto; menor puntuación cuanto más lejos quede el resultado.
- Letras: puntos según longitud de la palabra, con bonus por usar todas las letras.
- En partidas mixtas, sumar ambas pruebas.

---

## 6. Maze — Laberintos

**Prioridad de desarrollo:** alta  
**Género:** navegación y lógica espacial  
**Duración objetivo:** 20 segundos a 3 minutos  
**Control principal:** deslizar, pulsar dirección o usar teclado

### Objetivo

Encontrar un camino desde la entrada hasta la salida de un laberinto.

### Reglas

1. El tablero es una cuadrícula de celdas y paredes.
2. El jugador controla una ficha que se mueve por celdas libres adyacentes.
3. No se pueden atravesar paredes.
4. Se gana al alcanzar la salida.
5. El juego registra tiempo y pasos.

### Variantes

- Laberintos pequeños para partidas rápidas.
- Laberintos grandes.
- Límite de tiempo o movimientos.
- Visibilidad limitada: solo se muestra el entorno cercano.
- Llaves y puertas.
- Interruptores que modifican paredes.
- Portales.
- Dos personajes que deben llegar a sus destinos.
- Laberintos con rutas alternativas y recompensas opcionales.

### Generación procedural

Usar algoritmos de generación de laberintos, como DFS recursivo, Prim aleatorio o Kruskal. Comprobar que entrada y salida están conectadas. Controlar dificultad mediante tamaño, bifurcaciones, longitud de la ruta óptima y cantidad de callejones sin salida.

### Puntuación

Tiempo y número de pasos, comparados con la ruta óptima o con un umbral definido.

---

## 7. Make 24 — Operaciones para alcanzar 24

**Prioridad de desarrollo:** alta  
**Género:** cálculo mental  
**Duración objetivo:** 15 a 60 segundos  
**Control principal:** seleccionar números y operaciones

### Objetivo

Combinar cuatro números utilizando operaciones aritméticas para obtener exactamente 24.

### Reglas

1. Mostrar cuatro números.
2. El jugador debe utilizar cada número exactamente una vez.
3. Se permiten suma, resta, multiplicación y división.
4. Se pueden usar paréntesis y cambiar el orden de las operaciones.
5. No se permiten divisiones por cero.
6. Una expresión es correcta si su resultado es exactamente 24, respetando la precisión matemática definida.

### Variantes

- Objetivo fijo 24.
- Objetivo variable.
- Números enteros o con decimales, según dificultad.
- Modo contrarreloj.
- Modo con pistas.
- Rondas encadenadas.
- Reto diario.
- Modo “encuentra todas las soluciones”.

### Generación procedural

Generar cuatro números y comprobar mediante búsqueda exhaustiva de combinaciones y operaciones si existe al menos una solución. Guardar una solución de referencia. Se pueden generar retos con una sola solución o con múltiples soluciones.

### Puntuación

Resolver rápido, usar los cuatro números y, en modo avanzado, encontrar varias expresiones distintas.

### Casos límite

- Definir tolerancia numérica para evitar errores de coma flotante.
- Mostrar la expresión paso a paso.
- Evitar que una misma expresión se cuente varias veces por cambios irrelevantes de paréntesis.

---

## 8. KenKen — Cuadrícula de operaciones

**Prioridad de desarrollo:** media-alta  
**Género:** lógica matemática  
**Duración objetivo:** 2 a 8 minutos  
**Control principal:** seleccionar una celda e introducir un número

### Objetivo

Completar una cuadrícula con números de forma que no se repitan en ninguna fila ni columna y que cada región cumpla su objetivo matemático.

### Reglas

1. El tamaño del tablero es `N × N`.
2. Cada fila y columna debe contener los números del 1 al N sin repetir.
3. El tablero está dividido en regiones o jaulas.
4. Cada jaula muestra un objetivo y una operación.
5. Los números de la jaula deben producir el objetivo mediante la operación indicada.
6. En jaulas de una sola celda, se muestra únicamente el valor.

### Variantes

- Tableros de 3×3 a 9×9.
- Operaciones de suma, resta, multiplicación y división.
- Jaulas pequeñas o grandes.
- Modo con errores visibles o modo estricto.
- Pistas progresivas.
- Retos diarios.
- Modo contrarreloj.

### Generación procedural

Crear primero una cuadrícula latina válida y dividirla en regiones conectadas. Calcular el objetivo de cada región y asignar una operación que permita obtenerlo. Comprobar que el puzle tenga solución única o controlar el número de soluciones.

### Puntuación

Tiempo, errores y pistas utilizadas. Ofrecer deshacer y notas provisionales.

---

## 9. Futoshiki — Números y desigualdades

**Prioridad de desarrollo:** media-alta  
**Género:** lógica matemática  
**Duración objetivo:** 2 a 8 minutos  
**Control principal:** introducir números en una cuadrícula

### Objetivo

Completar una cuadrícula con números sin repetirlos en filas ni columnas y respetando los signos de mayor que y menor que entre casillas.

### Reglas

1. El tablero es una cuadrícula `N × N`.
2. Cada fila y columna debe contener los números del 1 al N sin repetir.
3. Algunas casillas incluyen pistas iniciales.
4. Entre determinadas casillas hay signos de desigualdad.
5. El jugador debe completar todas las casillas respetando las pistas.

### Variantes

- Tableros de 4×4 a 9×9.
- Más o menos pistas iniciales.
- Más o menos desigualdades.
- Modo con errores visibles.
- Modo sin ayudas.
- Pistas progresivas.
- Retos diarios.

### Generación procedural

Generar una cuadrícula latina completa, seleccionar un subconjunto de valores como pistas y añadir desigualdades coherentes con la solución. Comprobar que el resultado tiene solución única cuando se use como nivel formal.

### Puntuación

Tiempo, errores y pistas utilizadas.

---

# 4. Recomendaciones transversales de producto

## 4.1. Dificultad

Cada juego debería ofrecer al menos tres niveles:

- **Fácil:** reglas visibles, tableros pequeños y ayudas disponibles.
- **Normal:** configuración estándar, sin ayudas automáticas.
- **Difícil:** tableros mayores, más restricciones o menos margen de error.

La dificultad debe depender de la complejidad real del reto, no solo del tamaño del tablero.

## 4.2. Retos diarios

Implementar un reto diario por juego con una semilla calculada a partir de la fecha y del identificador del juego. Todos los jugadores deben recibir el mismo reto ese día. La semilla debe poder reproducirse para revisar resultados y resolver incidencias.

## 4.3. Récords y estadísticas

Mostrar por juego:

- Mejor puntuación.
- Mejor tiempo.
- Menor número de movimientos.
- Partidas jugadas.
- Porcentaje de victorias.
- Racha de días jugando.
- Evolución de resultados.

Mostrar únicamente las métricas que tengan sentido para cada mecánica.

## 4.4. Ayudas

Las ayudas deben ser opcionales y estar adaptadas al juego:

- Sort: sugerir un movimiento legal.
- Flow Free: resaltar una conexión posible.
- Connect: indicar un vértice o segmento válido.
- Cifras y Letras: revelar una operación o una palabra posible.
- Maze: mostrar el siguiente tramo de la ruta.
- Make 24: mostrar una operación intermedia.
- KenKen/Futoshiki: revelar una pista o una casilla.

En modos competitivos, registrar el uso de ayudas y excluirlo o penalizarlo según las reglas.

## 4.5. Identidad visual compartida

Aunque cada juego tenga una mecánica distinta, la plataforma debe mantener:

- Tipografía y sistema de iconos comunes.
- Misma estructura de pantalla de inicio, pausa, resultado y catálogo.
- Animaciones breves y consistentes.
- Paleta de colores compartida, con un color de acento propio por juego.
- Sonidos discretos y opción para silenciarlos.
- Transiciones rápidas y sin exceso de elementos decorativos.

## 4.6. Arquitectura sugerida

Separar el código en módulos:

- `catalog`: metadatos, iconos, descripción y orden de juegos.
- `core`: estado de partida, cronómetro, puntuación, persistencia y estadísticas.
- `generation`: generadores de retos, semillas y validadores.
- `input`: abstracción de ratón, táctil y teclado.
- `ui`: componentes compartidos.
- `games/<game_id>`: reglas, estado, renderizado y lógica específica de cada juego.

Cada juego debería exponer una interfaz coherente, por ejemplo:

- `createGame(config, seed)`
- `getInitialState()`
- `handleAction(state, action)`
- `getStatus(state)`
- `getScore(state)`
- `getHint(state)` (opcional)
- `serialize(state)`
- `deserialize(data)`

La interfaz exacta puede adaptarse al framework elegido, pero las reglas de cada juego deben mantenerse separadas de la presentación.

---

# 5. Orden recomendado de desarrollo

Para validar pronto el atractivo de la colección y reutilizar componentes, se recomienda este orden:

1. **Sort:** mecánica fácil de entender, generación procedural y gran variedad de retos.
2. **Tetris:** bucle arcade muy probado y rejugabilidad elevada.
3. **Flow Free:** reglas simples, gran cantidad de niveles y buena experiencia táctil.
4. **Connect:** reutiliza parte de la interacción de trazado, pero con reglas propias.
5. **Cifras y Letras:** aporta variedad y dos modos con gran potencial diario.
6. **Maze:** generación procedural directa y múltiples variantes.
7. **Make 24:** motor matemático reutilizable para retos de cálculo.
8. **KenKen:** puzles generados a partir de una solución válida.
9. **Futoshiki:** comparte infraestructura de cuadrículas y restricciones con KenKen.

## 6. Criterios de aceptación para cada implementación

Un juego se considera listo para integrarse en la colección cuando:

- Las reglas se entienden sin consultar documentación externa.
- Se puede iniciar una partida en pocos segundos.
- La interacción principal funciona con ratón y pantalla táctil.
- No existen movimientos ilegales que puedan corromper el estado.
- Los retos generados son válidos y resolubles.
- La condición de victoria o derrota se detecta correctamente.
- Se puede reiniciar y generar una nueva partida.
- Se registran puntuación y estadísticas.
- Hay al menos tres niveles de dificultad o una progresión equivalente.
- El diseño visual encaja con el resto de la plataforma.
- Se han probado casos límite y tamaños de pantalla habituales.

---

**Nota para el agente de desarrollo:** prioriza primero un prototipo funcional y divertido de cada mecánica. No inviertas tiempo en sistemas complejos de progresión, monetización o efectos visuales antes de validar que el núcleo del juego es satisfactorio. La rejugabilidad debe venir de una buena mecánica y de retos variados, no de añadir fricción artificial.
