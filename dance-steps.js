/* Biblioteca de pasos para el bailarín. Requiere dancer.js (window.DanceRig).
   Ángulos: 0° = hacia abajo; negativo = lado izquierdo de la pantalla (tu izquierda en modo espejo).
   Brazos arriba: usar valores continuos (izquierdo -150…-190, derecho 150…190) para evitar giros raros. */
(function () {
  const P = (o) => DanceRig.pose(o);
  const S = (say, o, d) => ({ say, pose: P(o), d: d || 1 });

  const ARMS = {
    down: { lu: -10, lf: -14, ru: 10, rf: 14 },
    relax: { lu: -22, lf: -26, ru: 22, rf: 26 },
    low: { lu: -38, lf: -42, ru: 38, rf: 42 },
    side: { lu: -90, lf: -90, ru: 90, rf: 90 },
    v: { lu: -145, lf: -150, ru: 145, rf: 150 },
    up: { lu: -172, lf: -178, ru: 172, rf: 178 },
    hips: { lu: -18, lf: 32, ru: 18, rf: -32 },
    clap: { lu: -10, lf: 70, ru: 10, rf: -70 },
    cross: { lu: 20, lf: 60, ru: -20, rf: -60 },
    fistL: { lu: -40, lf: -170 },
    fistR: { ru: 40, rf: 170 },
    roundLow: { lu: -30, lf: 40, ru: 30, rf: -40 },
    roundMid: { lu: -45, lf: 55, ru: 45, rf: -55 },
    roundHigh: { lu: -140, lf: -190, ru: 140, rf: 190 }
  };
  const LEGS = {
    close: { lt: -3, ls: -3, rt: 3, rs: 3 },
    stand: { lt: -4, ls: -4, rt: 4, rs: 4 },
    wide: { lt: -12, ls: -12, rt: 12, rs: 12 },
    bend: { lt: -36, ls: 8, rt: 36, rs: -8 },
    deep: { lt: -45, ls: 12, rt: 45, rs: -12 },
    plie: { lt: -32, ls: 24, rt: 32, rs: -24 },
    wideBend: { lt: -38, ls: -10, rt: 38, rs: 10 }
  };

  const STEPS = {};

  /* ===================== HIP-HOP ===================== */
  STEPS['Hip-hop'] = [
    {
      id: 'hh-rebote', name: 'Rebote básico', level: 'Fácil', bpm: 92, snap: true,
      desc: 'La base del hip-hop: un rebote constante con las rodillas, siguiendo el pulso de la música.',
      tips: ['Mantén los pies al ancho de los hombros.', 'El movimiento sale de las rodillas, no de la espalda.', 'Deja que los hombros se muevan sueltos con cada rebote.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Baja: flexiona las rodillas', { ...LEGS.bend, ...ARMS.relax, torso: -4 }),
        S('Sube y estira las piernas', { lt: -9, ls: -9, rt: 9, rs: 9, ...ARMS.low }),
        S('Baja otra vez', { ...LEGS.bend, ...ARMS.relax, torso: 4 }),
        S('Sube y prepárate', { lt: -9, ls: -9, rt: 9, rs: 9, ...ARMS.low })
      ]
    },
    {
      id: 'hh-lateral', name: 'Paso lateral (step touch)', level: 'Fácil', bpm: 90, snap: true,
      desc: 'Un paso al lado y juntas el otro pie, con una palmada. Luego repites hacia el otro lado.',
      tips: ['Cuenta en voz alta: uno, dos, tres, cuatro.', 'Da pasos pequeños para no perder el ritmo.', 'La palmada cae justo cuando juntas los pies.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Paso a la izquierda', { hx: -34, lt: -10, ls: -10, rt: 24, rs: 24, ...ARMS.low, torso: -3 }),
        S('Junta los pies y aplaude', { hx: -34, lt: -3, ls: -3, rt: -10, rs: -10, ...ARMS.clap }),
        S('Paso a la derecha', { hx: 34, lt: -24, ls: -24, rt: 10, rs: 10, ...ARMS.low, torso: 3 }),
        S('Junta los pies y aplaude', { hx: 34, lt: 10, ls: 10, rt: 3, rs: 3, ...ARMS.clap })
      ]
    },
    {
      id: 'hh-pump', name: 'Pump con rebote', level: 'Intermedio', bpm: 90, snap: true,
      desc: 'Alterna los brazos como si empujaras al ritmo mientras rebotas con las rodillas.',
      tips: ['Cuando un puño sube, el otro brazo baja.', 'Aprieta el abdomen para mantener el control.', 'Empieza lento y sube la velocidad poco a poco.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Puño izquierdo arriba, baja el cuerpo', { ...LEGS.bend, ...ARMS.fistL, ru: 14, rf: 8, torso: -5 }),
        S('Sube y centra los brazos', { lt: -9, ls: -9, rt: 9, rs: 9, ...ARMS.low }),
        S('Puño derecho arriba, baja el cuerpo', { ...LEGS.bend, ...ARMS.fistR, lu: -14, lf: -8, torso: 5 }),
        S('Sube y centra los brazos', { lt: -9, ls: -9, rt: 9, rs: 9, ...ARMS.low })
      ]
    }
  ];

  /* ===================== SALSA ===================== */
  STEPS['Salsa'] = [
    {
      id: 'sa-basico', name: 'Paso básico lateral', level: 'Fácil', bpm: 96,
      desc: 'Cuenta 1-2-3, pausa, 5-6-7, pausa. Aquí lo ves en versión lateral para que se note mejor el cambio de peso. Después puedes hacerlo adelante y atrás.',
      tips: ['En la pausa (4 y 8) no das paso: solo marcas la cadera.', 'Pasos cortos y rodillas suaves, nunca rígidas.', 'Cambia el peso por completo en cada paso.'],
      counts: ['1', '2', '3', '–', '5', '6', '7', '–'],
      poses: [
        S('1 · Paso lateral con el pie izquierdo', { hx: -12, lt: -24, ls: -24, rt: 4, rs: 4, ...ARMS.relax }),
        S('2 · Regresa el peso al pie derecho', { hx: 6, lt: -26, ls: 4, rt: 6, rs: 6, ...ARMS.relax }),
        S('3 · Junta el pie izquierdo', { hx: 0, ...LEGS.stand, ...ARMS.relax }),
        S('Pausa: marca la cadera', { hx: 4, ...LEGS.stand, torso: 4, ...ARMS.low }),
        S('5 · Paso lateral con el pie derecho', { hx: 12, lt: -4, ls: -4, rt: 24, rs: 24, ...ARMS.relax }),
        S('6 · Regresa el peso al pie izquierdo', { hx: -6, lt: -6, ls: -6, rt: 26, rs: -4, ...ARMS.relax }),
        S('7 · Junta el pie derecho', { hx: 0, ...LEGS.stand, ...ARMS.relax }),
        S('Pausa: marca la cadera', { hx: -4, ...LEGS.stand, torso: -4, ...ARMS.low })
      ]
    },
    {
      id: 'sa-cadera', name: 'Movimiento de cadera cubano', level: 'Fácil', bpm: 90,
      desc: 'El sabor de la salsa: la cadera se mueve al cambiar el peso de una pierna a la otra mientras las rodillas se flexionan y estiran.',
      tips: ['La pierna con el peso se estira y la otra se flexiona.', 'Mantén los hombros tranquilos; la cadera trabaja.', 'Deja que los brazos acompañen suavemente.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Peso en la izquierda, cadera a la izquierda', { hx: -14, torso: 4, lt: -3, ls: -3, rt: 28, rs: -6, lu: -32, lf: -26, ru: 30, rf: 24 }),
        S('Peso en la derecha, cadera a la derecha', { hx: 14, torso: -4, lt: -28, ls: 6, rt: 3, rs: 3, lu: -30, lf: -24, ru: 32, rf: 26 }),
        S('Otra vez a la izquierda', { hx: -14, torso: 4, lt: -3, ls: -3, rt: 28, rs: -6, lu: -32, lf: -26, ru: 30, rf: 24 }),
        S('Otra vez a la derecha', { hx: 14, torso: -4, lt: -28, ls: 6, rt: 3, rs: 3, lu: -30, lf: -24, ru: 32, rf: 26 })
      ]
    },
    {
      id: 'sa-giro', name: 'Vuelta simple', level: 'Intermedio', bpm: 80, wrap: { turn: 360 },
      desc: 'Un giro completo de 4 tiempos con pasos pequeños y un brazo sobre la cabeza que guía el movimiento.',
      tips: ['Fija la mirada en un punto y gira la cabeza al final.', 'Mantén los codos cerca del cuerpo para girar fácil.', 'Termina con los pies juntos para poder seguir bailando.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('1 · Prepara el giro con un paso pequeño', { turn: 0, lt: -8, ls: -8, rt: 20, rs: 14, ru: 130, rf: 160, lu: -50, lf: -60 }),
        S('2 · Empieza a girar hacia la derecha', { turn: 100, lt: -14, ls: -4, rt: 8, rs: 8, ru: 150, rf: 175, lu: -50, lf: -60 }),
        S('3 · Sigue girando, cuerpo firme', { turn: 230, lt: 10, ls: 10, rt: -8, rs: -8, ru: 150, rf: 175, lu: -50, lf: -60 }),
        S('4 · Termina de frente y junta los pies', { turn: 330, ...LEGS.stand, ru: 120, rf: 150, lu: -40, lf: -50 })
      ]
    }
  ];

  /* ===================== BACHATA ===================== */
  STEPS['Bachata'] = [
    {
      id: 'ba-basico', name: 'Paso básico (3 pasos + tap)', level: 'Fácil', bpm: 100,
      desc: 'Tres pasos hacia un lado y en el cuarto tiempo un toque de pie con cadera. Luego regresas hacia el otro lado.',
      tips: ['En el cuarto tiempo sube la cadera del lado del pie que toca.', 'Los pasos son cortos y relajados.', 'Mantén las rodillas ligeramente flexionadas.'],
      counts: ['1', '2', '3', '4', '5', '6', '7', '8'],
      poses: [
        S('1 · Paso a la izquierda', { hx: -15, lt: -22, ls: -22, rt: 3, rs: 3, ...ARMS.relax }),
        S('2 · Junta el pie derecho', { hx: -30, lt: -3, ls: -3, rt: -12, rs: -12, ...ARMS.relax }),
        S('3 · Paso a la izquierda', { hx: -45, lt: -22, ls: -22, rt: 3, rs: 3, ...ARMS.relax }),
        S('4 · Toca con el pie derecho y sube la cadera', { hx: -45, lt: -3, ls: -3, rt: -25, rs: 8, torso: 6, ...ARMS.low }),
        S('5 · Paso a la derecha', { hx: -30, lt: -3, ls: -3, rt: 22, rs: 22, ...ARMS.relax }),
        S('6 · Junta el pie izquierdo', { hx: -15, lt: 12, ls: 12, rt: 3, rs: 3, ...ARMS.relax }),
        S('7 · Paso a la derecha', { hx: 0, lt: -3, ls: -3, rt: 22, rs: 22, ...ARMS.relax }),
        S('8 · Toca con el pie izquierdo y sube la cadera', { hx: 0, lt: 25, ls: -8, rt: 3, rs: 3, torso: -6, ...ARMS.low })
      ]
    },
    {
      id: 'ba-cadera', name: 'Movimiento de cadera', level: 'Fácil', bpm: 100,
      desc: 'La cadera dibuja un movimiento lateral suave mientras las rodillas suben y bajan. Es la esencia sensual de la bachata.',
      tips: ['Imagina que dibujas una línea de lado a lado con la cadera.', 'El pecho se mantiene tranquilo y erguido.', 'Primero hazlo sin música, luego con ritmo.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Cadera a la izquierda', { hx: -14, torso: 6, lt: -4, ls: -4, rt: 24, rs: -4, ...ARMS.relax }),
        S('Centro: sube suave', { hx: 0, torso: 0, lift: 3, ...LEGS.stand, ...ARMS.relax }),
        S('Cadera a la derecha', { hx: 14, torso: -6, lt: -24, ls: 4, rt: 4, rs: 4, ...ARMS.relax }),
        S('Centro: sube suave', { hx: 0, torso: 0, lift: 3, ...LEGS.stand, ...ARMS.relax })
      ]
    },
    {
      id: 'ba-ola', name: 'Ola corporal', level: 'Intermedio', bpm: 80,
      desc: 'Una onda que recorre el cuerpo de la cadera a los hombros, con las rodillas guiando el movimiento.',
      tips: ['Piensa en una ola que sube desde las rodillas.', 'Mueve la cabeza al final, no al principio.', 'Practica frente a un espejo para ver la ola.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Cadera a la derecha, pecho a la izquierda', { hx: 12, torso: -9, head: 8, ...LEGS.bend, ...ARMS.low }),
        S('Centro: sube con los brazos', { hx: 0, torso: 0, head: 0, lift: 2, ...LEGS.stand, lu: -70, lf: -80, ru: 70, rf: 80 }),
        S('Cadera a la izquierda, pecho a la derecha', { hx: -12, torso: 9, head: -8, ...LEGS.bend, ...ARMS.low }),
        S('Centro: sube con los brazos', { hx: 0, torso: 0, head: 0, lift: 2, ...LEGS.stand, lu: -70, lf: -80, ru: 70, rf: 80 })
      ]
    }
  ];

  /* ===================== BALLET ===================== */
  STEPS['Ballet'] = [
    {
      id: 'bl-plie', name: 'Plié y relevé', level: 'Fácil', bpm: 56,
      desc: 'Dos movimientos básicos: flexionar las rodillas con la espalda larga (plié) y elevarte sobre las puntas (relevé).',
      tips: ['Las rodillas se abren hacia la misma dirección que los pies.', 'Mantén la espalda larga y los hombros abajo.', 'Sube y baja con control, sin dejarte caer.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Primera posición, brazos redondeados abajo', { ...LEGS.close, ...ARMS.roundLow }),
        S('Plié: flexiona las rodillas', { ...LEGS.plie, ...ARMS.roundLow }),
        S('Relevé: sube sobre las puntas', { ...LEGS.close, lift: 11, ...ARMS.roundMid }),
        S('Baja con control', { ...LEGS.close, ...ARMS.roundLow })
      ]
    },
    {
      id: 'bl-brazos', name: 'Port de bras', level: 'Fácil', bpm: 56,
      desc: 'El recorrido elegante de los brazos por sus posiciones: abajo, al frente, arriba y abiertos.',
      tips: ['Los codos nunca se cuelgan: siempre redondeados.', 'La mirada acompaña la mano.', 'Mueve los brazos como si pesaran muy poco.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Brazos redondeados abajo', { ...LEGS.close, ...ARMS.roundLow }),
        S('Brazos redondeados al frente', { ...LEGS.close, ...ARMS.roundMid, head: 4 }),
        S('Brazos redondeados arriba', { ...LEGS.close, ...ARMS.roundHigh, head: -3 }),
        S('Abre los brazos a los lados', { ...LEGS.close, lu: -75, lf: -85, ru: 75, rf: 85 })
      ]
    },
    {
      id: 'bl-pirueta', name: 'Pirueta (giro en passé)', level: 'Avanzado', bpm: 60, wrap: { turn: 360 },
      desc: 'Un giro sobre una pierna con el pie de la otra apoyado en la rodilla. Requiere equilibrio: practica cerca de una pared.',
      tips: ['Fija un punto con la mirada y gira la cabeza al último momento.', 'Aprieta el abdomen y sube hacia arriba, no hacia atrás.', 'Primero practica solo el equilibrio en passé.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Plié de preparación', { turn: 0, ...LEGS.plie, ...ARMS.roundMid }),
        S('Sube a passé y empieza a girar', { turn: 100, lt: -2, ls: -2, rt: 60, rs: -60, lift: 11, ...ARMS.roundHigh }),
        S('Gira con el cuerpo firme', { turn: 230, lt: -2, ls: -2, rt: 60, rs: -60, lift: 11, ...ARMS.roundHigh }),
        S('Termina de frente y baja', { turn: 330, ...LEGS.close, lift: 4, ...ARMS.roundMid })
      ]
    }
  ];

  /* ===================== K-POP ===================== */
  STEPS['K-pop'] = [
    {
      id: 'kp-impacto', name: 'Brazos de impacto', level: 'Fácil', bpm: 100, snap: true,
      desc: 'Movimientos marcados y precisos: cada pose cae exactamente en el tiempo, como en una coreografía de grupo.',
      tips: ['Cada pose debe “pararse” en seco al llegar al tiempo.', 'Los codos y manos marcan líneas rectas.', 'Mira al frente con actitud.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Brazo derecho a un lado, puño izquierdo al hombro', { ...LEGS.wide, ru: 90, rf: 90, ...ARMS.fistL }),
        S('Cambia: brazo izquierdo al lado', { ...LEGS.wide, lu: -90, lf: -90, ...ARMS.fistR }),
        S('Brazos en V hacia arriba', { ...LEGS.wide, ...ARMS.v }),
        S('Cruza los brazos en X', { ...LEGS.close, ...ARMS.cross })
      ]
    },
    {
      id: 'kp-salto', name: 'Salto y pose', level: 'Intermedio', bpm: 100, snap: true,
      desc: 'Agáchate para tomar impulso, salta con los brazos arriba y aterriza en una pose firme con las manos en la cadera.',
      tips: ['Aterriza con las rodillas flexionadas para amortiguar.', 'La pose final debe quedarse quieta un instante.', 'Empieza con saltos pequeños.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Agáchate y toma impulso', { ...LEGS.bend, lu: -5, lf: -10, ru: 5, rf: 10 }),
        S('¡Salta con los brazos arriba!', { lift: 28, lt: -22, ls: 12, rt: 22, rs: -12, ...ARMS.v }),
        S('Aterriza con las rodillas flexionadas', { ...LEGS.bend, ...ARMS.relax }),
        S('Pose firme con manos en la cadera', { ...LEGS.wide, ...ARMS.hips })
      ]
    },
    {
      id: 'kp-giro', name: 'Giro y pose final', level: 'Avanzado', bpm: 92, snap: true, wrap: { turn: 360 },
      desc: 'Un giro rápido con los brazos pegados al cuerpo y una pose final con los brazos en V.',
      tips: ['Pega los brazos al cuerpo para girar más rápido.', 'Cae en la pose exactamente en el cuarto tiempo.', 'Mantén los pies juntos durante el giro.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Prepara el giro', { turn: 0, ...LEGS.bend, ...ARMS.cross }),
        S('Gira: brazos pegados', { turn: 120, ...LEGS.close, lift: 3, lu: -12, lf: 40, ru: 12, rf: -40 }),
        S('Sigue girando', { turn: 250, ...LEGS.close, lift: 3, lu: -12, lf: 40, ru: 12, rf: -40 }),
        S('Pose final: brazos en V', { turn: 340, ...LEGS.wide, ...ARMS.v })
      ]
    }
  ];

  /* ===================== REGGAETÓN ===================== */
  STEPS['Reggaetón'] = [
    {
      id: 'rg-rebote', name: 'Rebote de cadera (dembow)', level: 'Fácil', bpm: 94,
      desc: 'Rodillas flexionadas y cadera que se balancea de lado a lado siguiendo el golpe grave de la música.',
      tips: ['Piernas abiertas y rodillas dobladas todo el tiempo.', 'La cadera se mueve, los hombros se quedan tranquilos.', 'Siente el golpe grave en el abdomen.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Cadera a la izquierda', { hx: -12, torso: 5, ...LEGS.wideBend, ...ARMS.hips }),
        S('Centro: sube un poco', { hx: 0, torso: 0, lt: -26, ls: -22, rt: 26, rs: 22, ...ARMS.hips }),
        S('Cadera a la derecha', { hx: 12, torso: -5, ...LEGS.wideBend, ...ARMS.hips }),
        S('Centro: sube un poco', { hx: 0, torso: 0, lt: -26, ls: -22, rt: 26, rs: 22, ...ARMS.hips })
      ]
    },
    {
      id: 'rg-lateral', name: 'Paso lateral dembow', level: 'Fácil', bpm: 94, snap: true,
      desc: 'Pasos laterales con las rodillas bajas y los puños al pecho, marcando cada tiempo con un pequeño golpe.',
      tips: ['Mantén el cuerpo bajo en todo momento.', 'Los puños suben al pecho en cada paso.', 'Da pasos cortos y rápidos.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Paso a la izquierda', { hx: -28, lt: -22, ls: -14, rt: 26, rs: 22, ...ARMS.fistL, ...{ ru: 40, rf: 170 }, torso: -3 }),
        S('Junta y marca el golpe', { hx: -28, lt: -26, ls: 4, rt: 26, rs: -4, ...ARMS.relax, lift: 0 }),
        S('Paso a la derecha', { hx: 28, lt: -26, ls: -22, rt: 22, rs: 14, ...ARMS.fistL, ru: 40, rf: 170, torso: 3 }),
        S('Junta y marca el golpe', { hx: 28, lt: -26, ls: 4, rt: 26, rs: -4, ...ARMS.relax })
      ]
    },
    {
      id: 'rg-brazos', name: 'Cadera con brazos arriba', level: 'Intermedio', bpm: 90,
      desc: 'Combina el balanceo de cadera con los brazos arriba para una pose más abierta y llena de confianza.',
      tips: ['Los brazos se mueven suaves, sin tensión.', 'Sigue con la cadera el golpe grave.', 'Sonríe y mira al frente.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Cadera a la izquierda, brazos arriba', { hx: -14, torso: 5, ...LEGS.wideBend, ...ARMS.v }),
        S('Baja los brazos al centro', { hx: 0, torso: 0, lt: -26, ls: -22, rt: 26, rs: 22, lu: -80, lf: -60, ru: 80, rf: 60 }),
        S('Cadera a la derecha, brazos arriba', { hx: 14, torso: -5, ...LEGS.wideBend, ...ARMS.v }),
        S('Baja los brazos al centro', { hx: 0, torso: 0, lt: -26, ls: -22, rt: 26, rs: 22, lu: -80, lf: -60, ru: 80, rf: 60 })
      ]
    }
  ];

  /* ===================== CONTEMPORÁNEO ===================== */
  STEPS['Contemporáneo'] = [
    {
      id: 'ct-respiracion', name: 'Respiración y expansión', level: 'Fácil', bpm: 52,
      desc: 'Usa la respiración para mover el cuerpo: inhalas y los brazos se expanden; exhalas y el cuerpo se suelta.',
      tips: ['Inhala por la nariz mientras subes los brazos.', 'Al exhalar, deja caer la cabeza y los hombros.', 'Mueve todo despacio, con fluidez.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Parado, brazos sueltos', { ...LEGS.stand, ...ARMS.down }),
        S('Inhala: abre los brazos', { ...LEGS.stand, lu: -90, lf: -100, ru: 90, rf: 100, head: -4 }),
        S('Brazos arriba, pecho abierto', { ...LEGS.stand, lift: 4, ...ARMS.up, torso: 3, head: -6 }),
        S('Exhala: suelta el cuerpo', { ...LEGS.bend, lu: -4, lf: -18, ru: 4, rf: 18, head: 18, torso: 0 })
      ]
    },
    {
      id: 'ct-caida', name: 'Caída y recuperación', level: 'Intermedio', bpm: 58,
      desc: 'Dejas caer el peso hacia un lado y lo recuperas con una subida fluida, como un péndulo.',
      tips: ['Deja que el peso del cuerpo “caiga” sin tensión.', 'La recuperación sale desde la pierna que empuja el piso.', 'Los brazos siguen el movimiento del torso.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Cae hacia la izquierda', { hx: -18, torso: -12, head: -8, lt: -6, ls: -6, rt: 24, rs: -4, lu: -70, lf: -80, ru: -30, rf: -20 }),
        S('Recupera hacia arriba', { hx: 0, torso: 0, head: 0, lift: 3, ...LEGS.stand, ...ARMS.up }),
        S('Cae hacia la derecha', { hx: 18, torso: 12, head: 8, lt: -24, ls: 4, rt: 6, rs: 6, ru: 70, rf: 80, lu: 30, lf: 20 }),
        S('Recupera hacia arriba', { hx: 0, torso: 0, head: 0, lift: 3, ...LEGS.stand, ...ARMS.up })
      ]
    },
    {
      id: 'ct-espiral', name: 'Espiral (giro lento)', level: 'Avanzado', bpm: 56, wrap: { turn: 360 },
      desc: 'Un giro continuo y lento con los brazos que se abren y suben, como si el cuerpo dibujara una espiral.',
      tips: ['Imagina que un hilo te sube desde la cabeza mientras giras.', 'El peso pasa suavemente de un pie al otro.', 'Mantén los brazos redondeados y relajados.'],
      counts: ['1', '2', '3', '4'],
      poses: [
        S('Inicia con los brazos al frente', { turn: 0, ...LEGS.stand, ...ARMS.roundMid }),
        S('Empieza la espiral y abre los brazos', { turn: 100, ...LEGS.stand, lift: 2, lu: -90, lf: -100, ru: 90, rf: 100 }),
        S('Sigue girando, brazos arriba', { turn: 230, ...LEGS.stand, lift: 5, ...ARMS.roundHigh }),
        S('Termina de frente y suelta', { turn: 330, ...LEGS.bend, ...ARMS.relax, head: 8 })
      ]
    }
  ];

  window.DANCE_STEPS = STEPS;
})();
