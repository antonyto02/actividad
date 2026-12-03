// Guion del sociodrama "El deploy del viernes".
// Lo usan el servidor (para avanzar), el proyector y los celulares.
// Para cambiar un diálogo, edita solo este archivo.

export const PERSONAJES = {
  // color: para el proyector (fondo oscuro) · tinta: para los celulares (fondo claro)
  IDALY: { nombre: 'Idaly', rol: 'Líder del proyecto', color: '#de86a5', tinta: '#a8566d' },
  JOSE: { nombre: 'Jose', rol: 'Desarrollador 1', color: '#74a3e6', tinta: '#41709f' },
  REYES: { nombre: 'Reyes', rol: 'Desarrollador 2', color: '#67bda3', tinta: '#4f8466' },
  ANTONIO: { nombre: 'Antonio', rol: 'Locutor', color: '#d0d0d0', tinta: '#4a4a4a' },
};

export const ACTORES = ['IDALY', 'JOSE', 'REYES'];

// ---- ayudantes para escribir líneas -------------------------------------
const L = (quien, texto, extra = {}) => ({ quien, texto, tipo: 'linea', ...extra }); // diálogo
const S = (texto, extra = {}) => ({ texto, tipo: 'acotacion', ...extra });        // acotación
const R = (texto, extra = {}) => ({ quien: 'ANTONIO', texto, tipo: 'narra', ...extra }); // narración
const N = (texto, extra = {}) => ({ texto, tipo: 'nota', ...extra });              // nota solo para Antonio
const M = (quien, texto, extra = {}) => ({ quien, texto, tipo: 'mimica', ...extra }); // acción sin hablar (es turno)
const T = (quien, op) => ({ quien, tipo: 'llamada', texto: '', ...op });             // llamada que maneja el actor desde su celular

export const OPCIONES = {
  // Las cartas son de cada personaje (ver e1-defensas): A = admite · D = defiende.
  actitud: { pregunta: '¿Qué carta elige su personaje?' },
  // Soluciones del equipo, no de un personaje. Cada una dice qué se hace y qué cuesta.
  v2: {
    pregunta: '¿Cómo lo resuelven?',
    opciones: {
      A: { titulo: 'Aceptar, pero organizados', texto: 'Decirle que sí al cliente, pero repartiendo las noches entre los tres, a cambio de otra semana de desvelos sin pago: dirección no autoriza horas extra.' },
      B: { titulo: 'Negociar con el cliente', texto: 'Entregar una parte el viernes y el resto en dos semanas, pero en horario normal y con pruebas, a cambio de darle al cliente un descuento que sale del bono del equipo.' },
      C: { titulo: 'Cambiar las reglas', texto: 'No prometer ninguna fecha sin que el equipo estime ni sacar nada sin revisión ni pruebas, a cambio de perder al cliente: este viernes no se entrega nada y se va con otra empresa.' },
    },
  },
  v3: {
    pregunta: '¿Quién tuvo la culpa?',
    opciones: {
      A: { titulo: 'Idaly', texto: 'Líder del proyecto', personaje: 'IDALY' },
      B: { titulo: 'Jose', texto: 'Desarrollador 1', personaje: 'JOSE' },
      C: { titulo: 'Reyes', texto: 'Desarrollador 2', personaje: 'REYES' },
    },
  },
};

// ---- escena 2: un caso por cada combinación de cartas ---------------------
// Cartas [Idaly, Jose, Reyes]: A = admite · D = defiende (2 × 2 × 2 = 8 casos).
// Cada caso tiene 3 partes: el viernes (se resuelve el error), la madrugada (narración) y el lunes (regresa el nudo).
function caso(n, [idaly, jose, reyes], { viernes, madrugada, lunes }) {
  const cuando = { aIDALY: idaly, aJOSE: jose, aREYES: reyes };
  const conCartas = (lineas) => lineas.map((l) => ({ ...l, cuando })); // así cada actor ve qué carta eligió su sección
  return [
    {
      id: `e2-c${n}-viernes`,
      titulo: `Escena 2 · Caso ${n} · El viernes`,
      hora: 'Viernes · 18:30',
      cuando,
      escena: { modo: 'crisis', camara: 'juntas' },
      overlay: null,
      aviso: 'Escena. Actúa la carta que eligió tu sección.',
      lineas: conCartas([R('El error sigue cobrándole doble a los usuarios. Alguien tiene que arreglarlo hoy.'), ...viernes]),
    },
    {
      id: `e2-c${n}-madrugada`,
      titulo: `Escena 2 · Caso ${n} · La madrugada`,
      hora: `Sábado · ${madrugada.hora} a. m.`,
      cuando,
      escena: { modo: 'noche', camara: 'general' },
      overlay: { tipo: 'alertas', variante: 'resuelto', hora: madrugada.hora, pruebas: madrugada.pruebas },
      aviso: 'Narración. Quietos.',
      lineas: conCartas([R(madrugada.texto)]),
    },
    {
      id: `e2-c${n}-lunes`,
      titulo: `Escena 2 · Caso ${n} · El lunes`,
      hora: 'Lunes · 10:00',
      cuando,
      escena: { modo: 'dia', camara: 'juntas' },
      overlay: null,
      aviso: 'Escena. Tu personaje sigue con su carta.',
      lineas: conCartas(lunes),
    },
  ];
}

const ESCENA2 = [
  // ---- caso 1 · los tres defienden
  ...caso(1, ['D', 'D', 'D'], {
    viernes: [
      L('IDALY', 'Yo ya hice mi parte: conseguí que el cliente no se fuera. Esto se arregla hoy.'),
      L('JOSE', 'Yo avisé desde el martes que no era realista. Y ya van tres semanas de noches sin pago; esta no la regalo.'),
      L('REYES', 'Y yo ya hice en tres días lo que era de dos semanas. No me quedo otra madrugada solo.'),
      L('IDALY', 'Si mañana sigue cobrando doble, el cliente se va. ¿Nadie se queda?'),
      L('JOSE', 'Ya les dije, hoy no.'),
      L('REYES', 'Yo igual, hoy no puedo.'),
      L('IDALY', 'Entonces yo hago el arreglo. Pero este mes no hay bono para nadie.'),
      L('JOSE', '¿Sin bono? Si ni las horas extra me pagan.'),
    ],
    madrugada: { hora: '3:00', pruebas: false, texto: 'A las tres de la mañana el error quedó corregido. Idaly hizo el arreglo sola, sin revisión y sin pruebas. Ese mes no hubo bonos. El lunes siguiente, reunión.' },
    lunes: [
      L('REYES', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Pero quiere otra función para el próximo viernes, y ya le dije que sí.'),
      L('JOSE', 'Lo digo desde hoy: no es realista. Y después de quitarnos el bono, en las noches no me quedo.'),
      L('REYES', 'Yo cumplo mi horario y ya. Si tiene que salir el viernes, que se encargue alguien más.'),
      L('IDALY', 'Entonces, ¿quién se va a encargar?'),
      S('Los tres se miran. Nadie contesta.'),
    ],
  }),

  // ---- caso 2 · solo Reyes admite
  ...caso(2, ['D', 'D', 'A'], {
    viernes: [
      L('IDALY', 'Yo ya hice mi parte: conseguí que el cliente no se fuera. Esto se arregla hoy.'),
      L('JOSE', 'Yo avisé desde el martes que no era realista. Y ya van tres semanas de noches sin pago; esta no la regalo.'),
      L('REYES', 'El error es de mi código; Jose no tuvo nada que ver. Yo hago el arreglo.'),
      L('IDALY', 'Que quede hoy. Avísenme cuando quede.'),
    ],
    madrugada: { hora: '3:00', pruebas: false, texto: 'A las tres de la mañana el error quedó corregido. Reyes hizo el arreglo solo otra vez; nadie revisó el código ni hizo pruebas. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Pero quiere otra función para el próximo viernes, y ya le dije que sí.'),
      L('REYES', 'Yo me apunto. Y si alguien puede revisar el código, qué mejor; no quiero que vuelva a pasar lo del viernes.'),
      L('JOSE', 'Lo digo desde hoy: no es realista. Y en las noches no me quedo.'),
      L('IDALY', 'Entonces Reyes hace el desarrollo, como el viernes.'),
      S('Reyes voltea a ver a Jose. Jose no contesta.'),
    ],
  }),

  // ---- caso 3 · solo Jose admite
  ...caso(3, ['D', 'A', 'D'], {
    viernes: [
      L('IDALY', 'Yo ya hice mi parte: conseguí que el cliente no se fuera. Esto se arregla hoy.'),
      L('JOSE', 'Hoy me quedo yo. Reyes ya cargó solo toda la semana.'),
      L('REYES', 'Yo ya hice en tres días lo que era de dos semanas. Hoy ya no doy más.'),
      L('IDALY', 'Que quede hoy. Avísenme cuando quede.'),
      L('JOSE', 'Si están las notas del código, puedo solo.'),
      L('REYES', 'Están en la carpeta del proyecto.'),
    ],
    madrugada: { hora: '5:00', pruebas: false, texto: 'A las cinco de la mañana el error quedó corregido. Jose hizo el arreglo solo, en un código que no conocía, y nadie hizo pruebas. Esta vez, el que se desveló solo fue Jose. El lunes siguiente, reunión.' },
    lunes: [
      L('REYES', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Pero quiere otra función para el próximo viernes, y ya le dije que sí.'),
      L('JOSE', 'Yo me apunto. Si nos repartimos las noches, yo tomo las que hagan falta.'),
      L('REYES', 'Yo cumplo mi horario y ya. Si tiene que salir el viernes, que se encargue alguien más.'),
      L('IDALY', 'Entonces Jose hace el desarrollo, como el viernes.'),
      S('Jose voltea a ver a Reyes. Reyes no contesta.'),
    ],
  }),

  // ---- caso 4 · Jose y Reyes admiten
  ...caso(4, ['D', 'A', 'A'], {
    viernes: [
      L('IDALY', 'Yo ya hice mi parte: conseguí que el cliente no se fuera. Esto se arregla hoy.'),
      L('JOSE', 'Hoy yo también me quedo. Reyes ya cargó solo toda la semana.'),
      L('REYES', 'El error es de mi código; Jose no tuvo nada que ver. Yo hago el arreglo y Jose revisa el código.'),
      L('IDALY', 'Perfecto. Avísenme cuando quede.'),
      L('JOSE', 'Va. Empezamos por los pagos.'),
      L('REYES', 'Y antes de subir el arreglo, hacemos las pruebas de los pagos.'),
    ],
    madrugada: { hora: '2:00', pruebas: true, texto: 'A las dos de la mañana el error quedó corregido. Reyes hizo el arreglo, Jose revisó el código y entre los dos hicieron las pruebas. Fue la primera vez que trabajaron juntos. Idaly se enteró al día siguiente. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Y como el viernes quedó tan bien, le dije que sí a otra función para el próximo viernes.'),
      L('REYES', 'Yo hago el desarrollo y Jose revisa el código. Si hace falta, trabajamos el fin de semana.'),
      L('JOSE', 'Va. Si hay que trabajar en las noches, yo también me quedo.'),
      L('IDALY', 'Listo. Le confirmo al cliente.'),
      S('Jose y Reyes se miran. Nadie dice nada.'),
    ],
  }),

  // ---- caso 5 · solo Idaly admite
  ...caso(5, ['A', 'D', 'D'], {
    viernes: [
      L('REYES', 'Yo ya hice en tres días lo que era de dos semanas. No me quedo otra madrugada.'),
      L('JOSE', 'Y yo avisé desde el martes que no era realista. Ya van tres semanas de noches sin pago; esta no la regalo.'),
      L('IDALY', 'Esto empezó cuando le dije que sí al cliente sin pensar en el equipo. Hoy me quedo yo a hacer el arreglo y las pruebas.'),
      L('REYES', 'Las notas del código están en la carpeta del proyecto.'),
    ],
    madrugada: { hora: '4:00', pruebas: true, texto: 'A las cuatro de la mañana el error quedó corregido. Idaly hizo el arreglo sola y, esta vez, con pruebas. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Quiere otra función para el próximo viernes. Esta vez no le dije que sí: le dije que primero lo veía con el equipo.'),
      L('REYES', 'Yo cumplo mi horario y ya. Si tiene que salir el viernes, que se encargue alguien más.'),
      L('JOSE', 'Lo digo desde hoy: no es realista. Y en las noches no me quedo.'),
      L('IDALY', 'Entonces, ¿qué le digo al cliente?'),
      S('Nadie contesta.'),
    ],
  }),

  // ---- caso 6 · Idaly y Reyes admiten
  ...caso(6, ['A', 'D', 'A'], {
    viernes: [
      L('JOSE', 'Yo avisé desde el martes que no era realista. Y ya van tres semanas de noches sin pago; esta no la regalo.'),
      L('REYES', 'El error es de mi código; Jose no tuvo nada que ver. Yo hago el arreglo.'),
      L('IDALY', 'Esto empezó cuando le dije que sí al cliente sin pensar en el equipo. Hoy me quedo a revisar el código y hacer las pruebas.'),
    ],
    madrugada: { hora: '2:00', pruebas: true, texto: 'A las dos de la mañana el error quedó corregido. Reyes hizo el arreglo, e Idaly revisó el código e hizo las pruebas. Jose se fue a su hora. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Quiere otra función para el próximo viernes. Esta vez no le dije que sí: le dije que primero lo veía con el equipo.'),
      L('REYES', 'Yo me apunto, como el viernes. Si hace falta quedarse en las noches, me quedo.'),
      L('JOSE', 'Lo digo desde hoy: no es realista. Y en las noches no me quedo.'),
      L('IDALY', 'Entonces, ¿qué le digo al cliente?'),
      S('Idaly y Reyes voltean a ver a Jose. Jose no contesta.'),
    ],
  }),

  // ---- caso 7 · Idaly y Jose admiten
  ...caso(7, ['A', 'A', 'D'], {
    viernes: [
      L('REYES', 'Yo ya hice en tres días lo que era de dos semanas. Hoy ya no doy más.'),
      L('JOSE', 'Hoy me quedo yo. Reyes ya cargó solo toda la semana.'),
      L('IDALY', 'Esto empezó cuando le dije que sí al cliente sin pensar en el equipo. Hoy me quedo a hacer las pruebas.'),
      L('REYES', 'Las notas del código están en la carpeta del proyecto.'),
    ],
    madrugada: { hora: '4:00', pruebas: true, texto: 'A las cuatro de la mañana el error quedó corregido. Jose no conocía el código, así que reescribió toda la parte de los pagos, e Idaly hizo las pruebas. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Quiere otra función para el próximo viernes. Esta vez no le dije que sí: le dije que primero lo veía con el equipo.'),
      L('REYES', 'Antes de eso: ¿quién reescribió mis pagos? Ese código era mío, y ahora ya no reconozco nada.'),
      L('JOSE', 'Fui yo. No entendía el código y preferí hacer los pagos de nuevo; puedo explicar qué cambié. Y para lo del viernes, me apunto.'),
      L('IDALY', 'Entonces, ¿quién hace el desarrollo: Reyes o Jose?'),
      S('Reyes y Jose se miran. Nadie contesta.'),
    ],
  }),

  // ---- caso 8 · los tres admiten
  ...caso(8, ['A', 'A', 'A'], {
    viernes: [
      L('IDALY', 'Esto empezó cuando le dije que sí al cliente sin pensar en el equipo. Hoy me quedo a ayudar.'),
      L('JOSE', 'Hoy yo también me quedo. Reyes ya cargó solo toda la semana.'),
      L('REYES', 'El error es de mi código; Jose no tuvo nada que ver. Yo hago el arreglo y Jose revisa el código.'),
      L('IDALY', 'Va. Yo hago las pruebas de los pagos.'),
    ],
    madrugada: { hora: '1:00', pruebas: true, texto: 'A la una de la mañana el error quedó corregido. Reyes hizo el arreglo, Jose revisó el código e Idaly hizo las pruebas. Fue la primera vez que trabajaron los tres juntos. El lunes siguiente, reunión.' },
    lunes: [
      L('JOSE', 'El cliente se quedó, ¿verdad?'),
      L('IDALY', 'Se quedó. Quiere otra función para el próximo viernes. Esta vez no le dije que sí: le dije que primero lo veía con el equipo.'),
      L('REYES', 'Con revisión y pruebas como el viernes, es trabajo de dos semanas. Yo me apunto igual.'),
      L('JOSE', 'Si hay que quedarse en las noches, me quedo.'),
      L('IDALY', 'Entonces, ¿qué le digo al cliente: que sí, o que en dos semanas?'),
      S('Los tres se miran. Nadie contesta.'),
    ],
  }),
];

// ---- pasos ---------------------------------------------------------------
// escena.modo: 'dia' | 'tarde' | 'noche' | 'crisis'      escena.camara: 'general' | 'escritorio' | 'juntas' | 'ventana'
// overlay.tipo: 'titulo' | 'reparto' | 'chat' | 'terminal' | 'alertas' | 'llamada' | 'congelados'
//               | 'cronometro' | 'votacion' | 'pregunta' | 'cierre' | 'pasos' | null
// reveal: el proyector y los celulares avanzan línea por línea (se usa en el chat)
// cuando: el paso (o la línea) solo existe si la votación o las cartas salieron así

export const PASOS = [
  {
    id: 'titulo',
    titulo: 'Inicio',
    escena: { modo: 'dia', camara: 'general' },
    overlay: { tipo: 'titulo' },
    aviso: 'Siéntense en sus sillas. Antonio va a empezar.',
    lineas: [
      R('Explica la dinámica: qué es un sociodrama y cómo va a funcionar (escenas, abogados, cartas y votaciones). Avisa que al final tendrán que elegir un culpable.'),
    ],
  },
  {
    id: 'reparto',
    titulo: 'Presentación del equipo',
    escena: { modo: 'dia', camara: 'general' },
    overlay: { tipo: 'reparto' },
    aviso: 'Antonio los presenta. Cuando diga tu nombre, saluda con la mano.',
    lineas: [
      R('Presenta al equipo y asigna a cada sección del salón el personaje que va a defender. Recuérdales: al final, ustedes deciden quién tuvo la culpa.'),
      N('Señala cada sección mientras la asignas.'),
    ],
  },

  // ---------------------------------------------------------------- escena 1
  {
    id: 'e1-miercoles',
    titulo: 'Escena 1 · La reunión del martes',
    hora: 'Martes · 18:00',
    escena: { modo: 'tarde', camara: 'juntas' },
    overlay: null,
    aviso: 'Escena. Actúen la reunión.',
    lineas: [
      L('IDALY', 'Equipo, el cliente quiere el módulo de descuentos para el viernes. Si no, se va con otra empresa. Ya le dije que sí.'),
      L('JOSE', '¿Para el viernes? Eso es trabajo de dos semanas. No es realista.'),
      L('REYES', 'Y aparte las pruebas. Nada más los pagos llevan dos días de pruebas.'),
      L('IDALY', 'Ya sé. Pero si perdemos a este cliente, va a haber recortes. Las pruebas se hacen después de la entrega.'),
      L('JOSE', 'Para eso hay que quedarse en las noches, y yo no puedo. Llevo tres semanas quedándome sin que me paguen las horas extra, y tengo un compromiso familiar.'),
      L('REYES', 'Yo me aviento el desarrollo. Pero aunque sea unas noches, voy a necesitar ayuda.'),
      L('IDALY', 'Hagan lo que puedan. El viernes sale sí o sí.'),
    ],
  },
  {
    id: 'e1-deploy',
    titulo: 'Escena 1 · El deploy',
    hora: 'Viernes · 17:30',
    escena: { modo: 'dia', camara: 'general' },
    overlay: { tipo: 'terminal', variante: 'falla' },
    aviso: 'Narración. Quietos en sus sillas.',
    lineas: [R('El viernes a las 5:30 de la tarde, la función se subió a producción.')],
  },
  {
    id: 'e1-alertas',
    titulo: 'Escena 1 · La llamada del cliente',
    hora: 'Viernes · 18:15',
    escena: { modo: 'crisis', camara: 'general' },
    overlay: { tipo: 'alertas', variante: 'falla', llamada: true, llamadaEn: 6500 },
    aviso: 'Idaly contesta la llamada desde su celular.',
    lineas: [
      T('IDALY', { modo: 'entrante', indicacion: 'Escucha con cara de preocupación y asiente un par de veces. No digas nada. Luego cuelga.' }),
    ],
  },
  {
    id: 'e1-reunion',
    titulo: 'Escena 1 · La reunión del viernes',
    hora: 'Viernes · 18:30',
    escena: { modo: 'crisis', camara: 'juntas' },
    overlay: null,
    aviso: 'Escena. Actúen la reunión.',
    lineas: [
      L('IDALY', 'Acaba de llamar el cliente. El módulo de descuentos les está cobrando doble a sus usuarios. Está furioso. ¿Qué pasó?'),
      L('REYES', 'Los pagos salieron sin pruebas; se iban a hacer después de la entrega. Y estuve solo hasta las 3 de la mañana toda la semana.'),
      L('JOSE', 'Yo dije desde el martes que no era realista.'),
      L('IDALY', '¿Y nadie revisó el código?'),
      S('Reyes voltea a ver a Jose.'),
      L('REYES', '¿Quién? Si me hubieras ayudado en las noches, a lo mejor no pasaba.'),
      L('JOSE', 'Y si el plazo hubiera sido realista, tampoco. Ya llevaba tres semanas quedándome sin que me pagaran.'),
      L('IDALY', '¿Y qué querían que hiciera? Si perdíamos a ese cliente, aquí no se quedaba ni la mitad.'),
    ],
  },
  {
    id: 'e1-congelados',
    titulo: 'Breakpoint',
    escena: { modo: 'crisis', camara: 'juntas' },
    overlay: { tipo: 'congelados' },
    congelado: true,
    aviso: 'BREAKPOINT. No te muevas.',
    lineas: [
      R('“Breakpoint.”'),
      R('“Aquí detenemos la historia. Abogados, les toca. Cada sección defiende a su personaje: ¿por qué tiene la razón? Y luego eligen su carta, de las dos que van a ver en pantalla: reconocer su error o sostener su postura. Su personaje la va a actuar. Empezamos con los abogados de Idaly.”'),
    ],
  },
  {
    id: 'e1-defensas',
    titulo: 'Defensas y carta de cada sección',
    escena: { modo: 'crisis', camara: 'juntas' },
    overlay: { tipo: 'cronometro', actitud: true },
    congelado: true,
    aviso: 'Tu sección te defiende y elige tu carta. Sigues en pausa.',
    cronometro: {
      etiqueta: 'Defensa',
      secciones: [
        // A = admite · D = defiende. "orden" es como se muestran, para que no siempre salga primero la misma.
        {
          quien: 'IDALY', pista: 'Si perdían al cliente había recortes de personal. Protegió los trabajos de todos.', orden: ['D', 'A'],
          opciones: {
            A: { titulo: 'Reconocer que, por cuidar al cliente, se olvidó de su equipo' },
            D: { titulo: 'Sostener que su parte era cuidar al cliente y evitar recortes' },
          },
        },
        {
          quien: 'JOSE', pista: 'Llevaba 3 semanas de horas extra sin pago, tenía un compromiso familiar y avisó a tiempo.', orden: ['A', 'D'],
          opciones: {
            A: { titulo: 'Reconocer que dejó solo a Reyes cuando más lo necesitaba' },
            D: { titulo: 'Sostener que avisó a tiempo y no le tocaba regalar más noches' },
          },
        },
        {
          quien: 'REYES', pista: 'Le dieron 3 días. Se quedó solo hasta las 3 a. m. toda la semana e hizo lo que pudo.', orden: ['D', 'A'],
          opciones: {
            A: { titulo: 'Reconocer que el error fue suyo y que Jose no tuvo la culpa' },
            D: { titulo: 'Sostener que hizo solo, en tres días, un trabajo de dos semanas' },
          },
        },
      ],
    },
    lineas: [
      N('Cuando la sección termine de defender, pregúntale qué carta elige su personaje (las 2 están en pantalla) y toca su respuesta.'),
      N('Si una sección no arranca, pregúntale a alguien por su nombre: “¿Tú crees que Jose debió quedarse en las noches?”'),
    ],
  },

  // ---------------------------------------------------------------- escena 2: el caso que salió de las 3 cartas
  ...ESCENA2,
  {
    id: 'e2-congelados',
    titulo: 'Breakpoint',
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: { tipo: 'congelados' },
    congelado: true,
    aviso: 'BREAKPOINT. No te muevas hasta el final.',
    lineas: [
      R('“Breakpoint.”'),
      R('“El mismo problema regresó. Ahora ya no son abogados: son el equipo. Cada sección, en una frase: ¿qué tendría que hacer el equipo? Empezamos con la sección de Idaly.”'),
    ],
  },
  {
    id: 'e2-analisis',
    titulo: 'Propuestas por sección',
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: { tipo: 'cronometro' },
    congelado: true,
    aviso: 'Propuestas. Sigues en pausa.',
    cronometro: {
      etiqueta: 'Propuesta',
      secciones: [{ quien: 'IDALY' }, { quien: 'JOSE' }, { quien: 'REYES' }],
    },
    lineas: [
      N('Repite en voz alta la idea de cada sección, para que todos la tengan presente.'),
    ],
  },
  {
    id: 'e2-discusion',
    titulo: 'Discusión de todo el salón',
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: { tipo: 'pregunta', texto: 'Ahora ustedes son el equipo. ¿Qué hacen?' },
    congelado: true,
    aviso: 'Discusión del salón. Sigues en pausa.',
    lineas: [
      R('“Ya escuchamos a las tres secciones. Ahora todos juntos: ¿qué hace este equipo?”'),
      N('Modera 1 o 2 minutos. Junta las ideas que se repiten y pasa a la votación.'),
    ],
  },
  {
    id: 'v2',
    titulo: 'Votación de la solución',
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: { tipo: 'votacion' },
    votacion: 'v2',
    congelado: true,
    aviso: 'Votación final. Cuando Antonio elija, aquí te sale tu final.',
    lineas: [
      R('“Escuchamos tres propuestas. Estas son tres formas de resolverlo, y ninguna sale gratis: cada una tiene un costo. ¿Cuál se parece más a lo que proponen? Levanten la mano.”'),
      N('Cuenta manos y haz clic en la opción que ganó.'),
    ],
  },

  // ---------------------------------------------------------------- escena 3: finales (sirven para los 8 casos)
  {
    id: 'f-A',
    titulo: 'Escena 3 · Final A',
    hora: 'Lunes · 10:20',
    cuando: { v2: 'A' },
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: null,
    aviso: 'Final A: aceptar, pero organizados.',
    lineas: [
      L('IDALY', 'Le decimos que sí al cliente. Las noches se reparten entre los tres. Ya hablé con dirección: las horas extra no se pagan.'),
      L('REYES', 'Yo hago el desarrollo. El lunes y el martes me quedo.'),
      L('JOSE', 'Yo reviso el código. El miércoles me quedo.'),
      L('IDALY', 'Y el jueves me quedo yo a hacer las pruebas. Nada sale sin revisión ni pruebas.'),
    ],
  },
  {
    id: 'f-A-2',
    titulo: 'Escena 3 · Final A (el viernes)',
    hora: 'Viernes siguiente · 17:30',
    cuando: { v2: 'A' },
    escena: { modo: 'dia', camara: 'general' },
    overlay: { tipo: 'terminal', variante: 'ok', llamada: true, llamadaEn: 8300 },
    aviso: 'Narración. Idaly contesta la llamada desde su celular.',
    lineas: [
      R('El viernes, la función salió sin errores. Los tres llegaron desvelados, y nadie cobró esas noches. El martes, el cliente volvió a llamar.'),
      T('IDALY', { modo: 'entrante', texto: '¿Otra para el viernes? …Le marco en un rato.' }),
      S('Idaly cuelga. Los tres se miran.'),
    ],
  },
  {
    id: 'f-B',
    titulo: 'Escena 3 · Final B',
    hora: 'Lunes · 10:20',
    cuando: { v2: 'B' },
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: null,
    aviso: 'Final B: negociar con el cliente.',
    lineas: [
      L('IDALY', 'Le ofrezco al cliente una parte el viernes y el resto en dos semanas.'),
      L('REYES', 'Para el viernes alcanza la mitad, con revisión y pruebas.'),
      L('JOSE', 'Y la otra mitad sale en las dos semanas, en horario normal.'),
    ],
  },
  {
    id: 'f-B-2',
    titulo: 'Escena 3 · Final B (la llamada)',
    hora: 'Lunes · 17:00',
    cuando: { v2: 'B' },
    escena: { modo: 'tarde', camara: 'juntas' },
    overlay: { tipo: 'llamada', saliente: true, llamadaEn: 0 },
    aviso: 'Idaly le llama al cliente desde su celular.',
    lineas: [
      T('IDALY', { modo: 'saliente', texto: '…Sí, la mitad el viernes y el resto en dos semanas. …¿Un descuento? …Va, hoy le confirmo.' }),
      R('El cliente aceptó, con un descuento. Dirección decidió que saliera del bono del equipo. El viernes salió la primera mitad, sin errores, y dos semanas después, el resto. Ese mes nadie tuvo bono.'),
      S('Los tres se miran.'),
    ],
  },
  {
    id: 'f-C',
    titulo: 'Escena 3 · Final C',
    hora: 'Lunes · 10:20',
    cuando: { v2: 'C' },
    escena: { modo: 'dia', camara: 'juntas' },
    overlay: null,
    aviso: 'Final C: cambiar las reglas.',
    lineas: [
      L('IDALY', 'Desde hoy, tres reglas. Uno: ninguna fecha se promete sin que el equipo estime antes.'),
      L('REYES', 'Dos: ningún código sale sin revisión.'),
      L('JOSE', 'Tres: si no está probado, no sale, aunque el cliente insista.'),
      L('IDALY', 'Con esas reglas, ¿cuánto lleva la función nueva?'),
      L('REYES', 'Con revisión y pruebas, dos semanas.'),
      L('JOSE', 'Para este viernes no sale nada.'),
    ],
  },
  {
    id: 'f-C-2',
    titulo: 'Escena 3 · Final C (la llamada)',
    hora: 'Lunes · 17:00',
    cuando: { v2: 'C' },
    escena: { modo: 'tarde', camara: 'juntas' },
    overlay: { tipo: 'llamada', saliente: true, llamadaEn: 0 },
    aviso: 'Idaly le llama al cliente desde su celular.',
    lineas: [
      T('IDALY', { modo: 'saliente', texto: '…Para este viernes no; en dos semanas, con pruebas. …Entiendo. …Buenas tardes.' }),
      R('El cliente se fue con otra empresa, y ese mes hubo recortes. El equipo siguió trabajando con las tres reglas, y desde entonces nada volvió a salir con errores.'),
      S('Los tres se miran.'),
    ],
  },

  // ---------------------------------------------------------------- cierre
  {
    id: 'v3',
    titulo: 'El juicio: ¿quién tuvo la culpa?',
    escena: { modo: 'dia', camara: 'ventana' },
    overlay: { tipo: 'votacion' },
    votacion: 'v3',
    aviso: 'Fin de la actuación. El salón elige un culpable.',
    lineas: [
      R('“Ahí termina la historia. Como les dije al inicio, ahora ustedes deciden: ¿quién tuvo la culpa? Levanten la mano.”'),
      N('Cuenta manos y elige. Si hay empate, decides tú.'),
    ],
  },
  {
    id: 'cierre-perspectivas',
    titulo: 'Cierre · Perspectivas',
    escena: { modo: 'dia', camara: 'ventana' },
    overlay: { tipo: 'cierre' },
    aviso: 'Cierre de Antonio.',
    lineas: [
      R('“La mayoría culpó a Idaly. Pero sus abogados nos dijeron que lo hizo para proteger los trabajos de todos.”', { cuando: { v3: 'A' } }),
      R('“La mayoría culpó a Jose. Pero sus abogados nos recordaron que avisó desde el martes y llevaba semanas sin pago.”', { cuando: { v3: 'B' } }),
      R('“La mayoría culpó a Reyes. Pero sus abogados nos recordaron que lo dejaron solo hasta las 3 de la mañana.”', { cuando: { v3: 'C' } }),
      R('“Fíjense: cada sección defendió a su personaje y todas tenían razones. Idaly protegió los trabajos, Reyes hizo lo que pudo con lo que le dieron, y Jose cuidó sus límites y avisó a tiempo. Los tres tenían razón, y aun así el equipo falló. No había un culpable; había tres perspectivas.”'),
      R('“Y les cuento algo: eligieran la carta que eligieran, el cliente iba a volver a pedir otro cambio. Porque si un equipo solo apaga el incendio y no cambia su forma de trabajar, el mismo problema regresa.”'),
    ],
  },
  {
    id: 'cierre-pasos',
    titulo: 'Cierre · Qué es el sociodrama',
    escena: { modo: 'dia', camara: 'ventana' },
    overlay: { tipo: 'pasos' },
    aviso: 'Cierre de Antonio.',
    lineas: [
      R('“Eso es un sociodrama. Tiene tres partes: la planeación, que fue preparar esta situación a partir de algo real; la ejecución, que fue la representación; y la evaluación, que fue lo que hicieron ustedes: analizarla, defender cada postura y decidir qué hacer.”'),
      R('“Nadie les dio la solución; la construyeron ustedes. Eso es lo que el sociodrama le aporta a un equipo: en lugar de hablar del problema en abstracto, lo ven pasar, se ponen en el lugar de cada persona y llegan juntos a un acuerdo. Un líder puede usar esta técnica con su equipo para que, cuando la situación llegue de verdad, todos sepan qué hacer.”'),
    ],
  },
  {
    id: 'gracias',
    titulo: 'Gracias',
    escena: { modo: 'dia', camara: 'ventana' },
    overlay: { tipo: 'gracias' },
    aviso: 'Todos dan las gracias.',
    lineas: [R('“Gracias.”')],
  },
];

// ---- lógica compartida ---------------------------------------------------

export const estadoInicial = () => ({ i: 0, sub: 0, votos: {}, llamada: null, t: Date.now() });

const cumple = (cuando, votos) => !cuando || Object.entries(cuando).every(([k, v]) => votos[k] === v);

export const pasoVisible = (paso, votos) => cumple(paso.cuando, votos);

export const lineasVisibles = (paso, votos) => paso.lineas.filter((l) => cumple(l.cuando, votos));

// Turnos de un paso: cada diálogo o narración es un turno que Antonio avanza.
// Las acotaciones se pegan al turno que sigue (o al último si van al final).
export function turnos(paso, votos) {
  const lista = [];
  let pendientes = [];
  for (const l of lineasVisibles(paso, votos)) {
    const anterior = lista[lista.length - 1];
    // Párrafos seguidos de Antonio = un solo turno (un solo palomeo).
    if (l.quien === 'ANTONIO' && anterior?.quien === 'ANTONIO' && !pendientes.length) {
      anterior.parrafos.push(l.texto);
      anterior.texto += ' ' + l.texto;
    } else if (l.tipo === 'linea' || l.tipo === 'narra' || l.tipo === 'mimica' || l.tipo === 'llamada') {
      lista.push({ ...l, parrafos: [l.texto], acotaciones: pendientes });
      pendientes = [];
    } else if (l.tipo === 'acotacion') {
      pendientes.push(l.texto);
    }
  }
  if (pendientes.length && lista.length) lista[lista.length - 1].despues = pendientes;
  return lista;
}

// Cuántos "sub pasos" tiene un paso: secciones del cronómetro o turnos de diálogo.
export function subPasos(paso, votos) {
  if (paso.cronometro) return paso.cronometro.secciones.length;
  return Math.max(1, turnos(paso, votos).length);
}

// Índice del siguiente paso visible (o -1). Si depende de una votación sin resolver, devuelve null.
export function indiceSiguiente(i, votos) {
  for (let j = i + 1; j < PASOS.length; j++) {
    const p = PASOS[j];
    if (p.cuando && Object.keys(p.cuando).some((k) => votos[k] == null)) return null;
    if (pasoVisible(p, votos)) return j;
  }
  return -1;
}

export function avanzar(estado) {
  const paso = PASOS[estado.i];
  if (estado.sub < subPasos(paso, estado.votos) - 1) return { ...estado, sub: estado.sub + 1, t: Date.now() };
  if (paso.votacion && !estado.votos[paso.votacion]) return estado; // falta votar
  if (paso.overlay?.actitud && !estado.votos['a' + paso.cronometro.secciones[estado.sub].quien]) return estado; // falta la actitud
  const j = indiceSiguiente(estado.i, estado.votos);
  if (j == null || j < 0) return estado;
  return { ...estado, i: j, sub: 0, t: Date.now() };
}

// La llamada del paso (si hay): índice del turno y el turno.
export function turnoLlamada(paso, votos) {
  if (paso.cronometro) return { k: -1, t: null };
  const ts = turnos(paso, votos);
  const k = ts.findIndex((t) => t.tipo === 'llamada');
  return { k, t: k >= 0 ? ts[k] : null };
}

// El actor contesta / llama (estado.llamada = 'en-curso') o cuelga (sigue la historia).
export function accionLlamada(estado, rol, accion) {
  const { k, t } = turnoLlamada(PASOS[estado.i], estado.votos);
  if (k < 0 || t.quien !== rol) return estado;
  const enTurno = { ...estado, sub: Math.max(estado.sub, k) };
  if (accion === 'contestar') {
    // Si solo tenía que decir algo antes de contestar, contestar termina su parte.
    if (!t.texto && !t.indicacion) return palomear(enTurno, k);
    return { ...enTurno, llamada: 'en-curso', t: Date.now() };
  }
  if (accion === 'colgar') return { ...palomear(enTurno, k), llamada: 'terminada' };
  return estado;
}

// Antonio palomea el turno k: lo marca como dicho (y los anteriores).
// Si toca uno ya palomeado, regresa a ese. Si palomea el último, pasa a la siguiente parte.
export function palomear(estado, k) {
  const paso = PASOS[estado.i];
  const n = subPasos(paso, estado.votos);
  if (!Number.isInteger(k) || k < 0 || k >= n) return estado;
  if (k < estado.sub) return { ...estado, sub: k, t: Date.now() };
  if (paso.overlay?.actitud && paso.cronometro.secciones.slice(0, k + 1).some((s) => !estado.votos['a' + s.quien])) return estado;
  if (k < n - 1) return { ...estado, sub: k + 1, t: Date.now() };
  return avanzar({ ...estado, sub: n - 1 });
}

// Opciones de actitud de un personaje, en el orden en que se muestran (letra = posición).
export function opcionesActitud(quien) {
  const s = PASOS.find((p) => p.overlay?.actitud)?.cronometro.secciones.find((x) => x.quien === quien);
  if (!s) return [];
  return s.orden.map((clave, n) => ({ letra: 'ABC'[n], clave, titulo: s.opciones[clave].titulo }));
}

// Actitud elegida por la sección del personaje (momento 1).
export function elegirActitud(estado, quien, opcion) {
  const paso = PASOS[estado.i];
  if (!paso.overlay?.actitud) return estado;
  const s = paso.cronometro.secciones[estado.sub];
  if (!s || s.quien !== quien || !s.opciones[opcion]) return estado;
  return { ...estado, votos: { ...estado.votos, ['a' + quien]: opcion }, t: Date.now() };
}

export function retroceder(estado) {
  if (estado.sub > 0) return { ...estado, sub: estado.sub - 1, t: Date.now() };
  for (let j = estado.i - 1; j >= 0; j--) {
    if (pasoVisible(PASOS[j], estado.votos)) return { ...estado, i: j, sub: 0, t: Date.now() };
  }
  return estado;
}

export function votar(estado, votacion, opcion) {
  const paso = PASOS[estado.i];
  if (paso.votacion !== votacion || !OPCIONES[votacion].opciones[opcion]) return estado;
  const votos = { ...estado.votos, [votacion]: opcion };
  return { ...estado, votos, t: Date.now() };
}
