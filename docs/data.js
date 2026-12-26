/* Contenido del curso: fases, temario de 70 semanas y las sesiones de la semana 1. */
window.AULA_DATA = (function () {
  var PHASES = [
    { n: 1, from: 1, to: 14, title: "Fase 1 · De A1 a A2", level: "A1, camino a A2", dates: "nov 2026 – feb 2027", words: [25, 60],
      goal: "Presentarte, hablar de tu rutina, contar lo que hiciste y hacer planes simples." },
    { n: 2, from: 15, to: 42, title: "Fase 2 · De A2 a B1", level: "A2, camino a B1", dates: "feb – sep 2027", words: [60, 110],
      goal: "Conversar sobre temas conocidos, narrar experiencias y escribir correos y relatos sencillos." },
    { n: 3, from: 43, to: 70, title: "Fase 3 · De B1 a B2", level: "B1, camino a B2 (examen B2 First)", dates: "sep 2027 – mar 2028", words: [120, 190],
      goal: "Defender una opinión, entender textos y audios de temas generales y escribir ensayos claros." }
  ];

  var FOCUS = [
    null,
    { name: "Presentación del tema", prompt: "Presenta la forma principal del tema de gramática: estructura afirmativa y uso básico." },
    { name: "Negativos y preguntas", prompt: "Trabaja los negativos, las preguntas y las respuestas cortas del tema de gramática." },
    { name: "Uso en contexto", prompt: "Trabaja el uso del tema en contexto, su contraste con estructuras parecidas ya vistas y los errores típicos de los hispanohablantes." },
    { name: "Vocabulario de la semana", prompt: "Amplía el vocabulario de la semana y úsalo con la gramática del tema." },
    { name: "Consolidación", prompt: "Consolida todo lo de la semana mezclando sus puntos y trabaja la práctica de la semana." },
    { name: "Práctica integrada", prompt: "Práctica integrada sin gramática nueva: una lectura del nivel con preguntas, dictado y una escritura más larga." },
    { name: "Repaso y mini examen", prompt: "Repaso y mini examen de toda la semana. El alumno necesita 70 % para pasar a la semana siguiente." }
  ];

  // t: "" lección, "r" repaso, "m" simulacro
  var WEEKS = [
    { g: "Verbo to be frente al presente simple: afirmativo, negativo y preguntas", v: "Datos personales, profesiones y países", s: "Escribir tu presentación personal" },
    { g: "Presente simple para rutinas; adverbios de frecuencia; la hora", v: "Rutina diaria, días y meses", s: "Describir un día normal de tu semana" },
    { g: "There is / there are; a, an, some, any; contables e incontables", v: "Casa, comida y bebida", s: "Describir tu casa y tu barrio" },
    { g: "Pasado simple I: was / were y verbos regulares", v: "Expresiones de tiempo pasado: yesterday, last week, ago", s: "Escuchar relatos cortos en pasado" },
    { g: "Pasado simple II: 30 verbos irregulares; negativos y preguntas con did", v: "Viajes y fin de semana", s: "Contar lo que hiciste ayer" },
    { g: "Presente continuo y su contraste con el presente simple", v: "Ropa, clima y acciones cotidianas", s: "Describir lo que pasa en una foto" },
    { t: "r", g: "Repaso de las semanas 1–6; pronombres y posesivos; this / that", v: "Familia y relaciones", s: "Mini examen de nivel A1" },
    { g: "Comparativos y superlativos", v: "Adjetivos, ciudades y lugares", s: "Comparar dos ciudades por escrito" },
    { g: "Futuro: going to para planes y will para predicciones", v: "Trabajo y oficina", s: "Escribir tus planes para el próximo mes" },
    { g: "Modales básicos: can, have to, must, should", v: "Salud, cuerpo y consejos", s: "Dar consejos y hablar de obligaciones" },
    { g: "Cantidades: much, many, a lot of, a few, a little, too, enough", v: "Compras, dinero y precios", s: "Diálogos en tiendas y restaurantes" },
    { g: "Presente perfecto I: experiencias con ever y never; participios", v: "Experiencias y viajes", s: "Preguntar y responder sobre experiencias" },
    { g: "Conectores and, but, because, so; preposiciones in, on, at; preguntas con wh-", v: "Transporte y direcciones", s: "Escribir un mensaje corto, como en A2 Key" },
    { t: "m", g: "Repaso general de la fase 1", v: "Repaso del vocabulario A2", s: "Simulacro de A2 Key y análisis de resultados" },

    { g: "Pasado continuo y su contraste con el pasado simple: when, while", v: "Relatos y accidentes", s: "Narrar una anécdota" },
    { g: "Presente perfecto II: for, since, just, already, yet; contraste con el pasado simple", v: "Trabajo y carrera", s: "Hablar de tu experiencia laboral" },
    { g: "Used to; verbos seguidos de -ing o de to + infinitivo", v: "Pasatiempos e infancia", s: "Escribir sobre cómo eras de niño" },
    { g: "Formas de futuro: will, going to y presente continuo; may y might", v: "Planes y tecnología", s: "Hacer predicciones y planes" },
    { g: "Primer condicional y cláusulas de tiempo: when, as soon as, unless", v: "Medio ambiente", s: "Hablar de causas y consecuencias" },
    { g: "Obligación y permiso: must, have to, mustn't, don't have to, be allowed to", v: "Normas, trabajo y educación", s: "Explicar las reglas de tu trabajo" },
    { t: "r", g: "Repaso de las semanas 15–20", v: "Repaso de vocabulario", s: "Mini examen. Escritura B1: el correo electrónico" },
    { g: "Segundo condicional", v: "Dinero y economía personal", s: "Hablar de situaciones imaginarias" },
    { g: "Voz pasiva en presente y pasado", v: "Procesos, industria y noticias", s: "Describir cómo se hace algo" },
    { g: "Oraciones de relativo: who, which, that, where, whose", v: "Personalidad y descripciones", s: "Describir personas y lugares" },
    { g: "Estilo indirecto I: say y tell", v: "Medios y comunicación", s: "Contar lo que dijo otra persona" },
    { g: "Pasado perfecto y tiempos narrativos", v: "Conectores narrativos", s: "Escritura B1: el relato" },
    { g: "Artículos a, the y sin artículo; both, either, neither", v: "Comida y restaurantes", s: "Lectura B1: textos cortos" },
    { t: "r", g: "Repaso de las semanas 22–27", v: "Repaso de vocabulario", s: "Mini examen. Escritura B1: el artículo" },
    { g: "Phrasal verbs I: los 50 más comunes; so y such", v: "Vida diaria", s: "Reconocer phrasal verbs al escuchar" },
    { g: "Patrones verbales: gerundio e infinitivo II", v: "Educación y estudios", s: "Escribir sobre tus estudios" },
    { g: "Question tags, preguntas indirectas, so do I / neither do I", v: "Acuerdo y desacuerdo", s: "Conversación: mostrar acuerdo y desacuerdo" },
    { g: "Modales de deducción: must be, might be, can't be", v: "Vocabulario para describir imágenes", s: "Speaking B1: describir una foto" },
    { g: "Presente perfecto continuo", v: "Salud y estilo de vida", s: "Hablar de hábitos recientes" },
    { g: "Adjetivos en -ed y -ing; adverbios; comparaciones con as … as", v: "Sentimientos y entretenimiento", s: "Escribir tu opinión sobre una película" },
    { t: "r", g: "Repaso de las semanas 29–34", v: "Repaso de vocabulario", s: "Mini examen. Lectura B1: partes 1 a 3" },
    { g: "Have something done; pronombres reflexivos; each other", v: "Servicios y hogar", s: "Hablar de servicios que contratas" },
    { g: "Wish e if only en presente; repaso de los condicionales 0, 1 y 2", v: "Viajes y transporte", s: "Expresar deseos" },
    { g: "Conectores B1: although, however, despite, in order to, so that", v: "Lenguaje de opinión", s: "Unir ideas en un texto" },
    { g: "Formación de palabras I: prefijos y sufijos", v: "Trabajo y negocios", s: "Lectura B1: partes 4 a 6" },
    { g: "Repaso de preguntas y tiempos verbales", v: "Sociedad", s: "Listening B1 completo y Speaking B1, partes 3 y 4" },
    { t: "r", g: "Repaso general de la gramática B1", v: "Repaso del vocabulario B1", s: "Práctica cronometrada de cada prueba" },
    { t: "m", g: "Corrección de tus errores frecuentes", v: "", s: "Simulacro completo de B1 Preliminary y análisis de resultados" },

    { g: "Tiempos narrativos; pasado perfecto continuo", v: "Colocaciones I", s: "Narrar con precisión" },
    { g: "Futuro continuo y futuro perfecto", v: "Ciencia y tecnología", s: "Hablar de tendencias" },
    { g: "Tercer condicional y condicionales mixtos", v: "Decisiones y arrepentimiento", s: "Hablar de lo que pudo haber sido" },
    { g: "Wish e if only en pasado; would rather; it's time", v: "Sentimientos", s: "Expresar arrepentimiento y preferencias" },
    { g: "Pasiva avanzada: it is said that; have / get something done", v: "Noticias, delito y ley", s: "Leer artículos de prensa" },
    { g: "Estilo indirecto II: preguntas, órdenes y verbos como suggest, deny, admit", v: "Comunicación", s: "Resumir una conversación" },
    { t: "r", g: "Repaso de las semanas 43–48", v: "Repaso de vocabulario", s: "Mini examen. Escritura B2: estructura del ensayo" },
    { g: "Modales en pasado: should have, must have, might have, can't have", v: "Historia y misterios", s: "Especular sobre el pasado" },
    { g: "Relativas explicativas y especificativas; cláusulas de participio", v: "Arte y cultura", s: "Escribir descripciones más ricas" },
    { g: "Gerundio e infinitivo avanzado: remember, stop, try", v: "Carrera profesional", s: "Hablar de tu trayectoria" },
    { g: "Inversión y énfasis: not only, hardly; what I need is…", v: "Economía y negocios", s: "Argumentar sobre temas económicos" },
    { g: "Phrasal verbs II; preposiciones dependientes: depend on, interested in", v: "Relaciones", s: "Use of English: detectar preposiciones" },
    { g: "Formación de palabras II", v: "Salud", s: "Use of English: parte 3" },
    { t: "r", g: "Repaso de las semanas 50–55", v: "Repaso de vocabulario", s: "Mini examen. Escritura B2: artículo y reseña" },
    { g: "Conectores avanzados; registro formal e informal", v: "Lenguaje formal", s: "Escritura B2: carta formal e informe" },
    { g: "Colocaciones II", v: "Expresiones fijas", s: "Use of English: partes 1 y 2" },
    { g: "Transformaciones de oraciones con palabra clave", v: "Estructuras equivalentes", s: "Use of English: parte 4" },
    { g: "Repaso gramatical dirigido", v: "Medio ambiente y viajes", s: "Reading B2: partes 5, 6 y 7. Inscripción al examen" },
    { g: "Repaso gramatical dirigido", v: "Educación y medios", s: "Listening B2: las 4 partes" },
    { g: "Lenguaje para comparar, opinar y negociar", v: "Frases útiles para el examen oral", s: "Speaking B2: las 4 partes" },
    { t: "m", g: "Sin tema nuevo", v: "", s: "Simulacro 1 completo y análisis de errores" },
    { g: "Refuerzo según el simulacro 1", v: "Vocabulario débil detectado", s: "Reading and Use of English con tiempo" },
    { g: "Refuerzo de tus errores de escritura", v: "Conectores y frases útiles", s: "Dos ensayos con tiempo" },
    { t: "m", g: "Sin tema nuevo", v: "", s: "Simulacro 2 completo y análisis de errores" },
    { g: "Refuerzo según el simulacro 2", v: "", s: "Listening y Speaking intensivos" },
    { t: "m", g: "Sin tema nuevo", v: "", s: "Simulacro 3 en condiciones reales" },
    { g: "Repaso de tus errores frecuentes", v: "Listas de vocabulario y phrasal verbs", s: "Práctica ligera de las 4 pruebas" },
    { t: "r", g: "Repaso final", v: "", s: "Estrategia para el día del examen. Examen B2 First" }
  ];

  function c(q, options, a, why) { return { type: "choice", q: q, options: options, a: a, why: why || "" }; }
  function f(q, a, why) { return { type: "fill", q: q, a: a, why: why || "" }; }
  function o(a, why) { return { type: "order", a: a, why: why || "" }; }
  function t(es, a, why) { return { type: "translate", es: es, a: a, why: why || "" }; }
  function q(text, options, a) { return { type: "choice", q: text, options: options, a: a, why: "" }; }

  var LESSONS = {
    w01d1: {
      title: "El verbo to be: am, is, are",
      objective: "Presentarte y decir quién eres, tu edad y tu profesión.",
      explain: [
        { h: "Qué es to be", p: "To be significa «ser» o «estar». En presente tiene tres formas: am, is y are. Se usa para decir quién eres, tu edad, tu profesión, tu origen y dónde estás.",
          ex: [{ en: "I am an accountant.", es: "Soy contador." }, { en: "She is from Peru.", es: "Ella es de Perú." }, { en: "We are at home.", es: "Estamos en casa." }] },
        { h: "Qué forma va con cada persona", p: "Con I va am. Con he, she, it va is. Con we, you, they va are. Al hablar casi siempre se contrae: I'm, he's, she's, it's, we're, you're, they're.",
          ex: [{ en: "I'm 32 years old.", es: "Tengo 32 años." }, { en: "He's a doctor.", es: "Él es médico." }, { en: "They're my friends.", es: "Ellos son mis amigos." }] },
        { h: "Dos diferencias con el español", p: "La edad se dice con to be, no con have: I am 32 years old. Y las profesiones llevan a o an: se usa an cuando la palabra siguiente empieza con sonido de vocal.",
          ex: [{ en: "I am 32 years old.", es: "Tengo 32 años." }, { en: "She is an engineer.", es: "Ella es ingeniera." }, { en: "He is a lawyer.", es: "Él es abogado." }] }
      ],
      vocab: [
        { en: "name", es: "nombre", ex: "My name is Carlos." },
        { en: "job", es: "trabajo, empleo", ex: "What is your job?" },
        { en: "accountant", es: "contador", ex: "I am an accountant." },
        { en: "teacher", es: "profesor, profesora", ex: "She is a teacher." },
        { en: "engineer", es: "ingeniero, ingeniera", ex: "He is an engineer." },
        { en: "country", es: "país", ex: "Peru is a beautiful country." },
        { en: "married", es: "casado, casada", ex: "My sister is married." },
        { en: "single", es: "soltero, soltera", ex: "I am single." }
      ],
      exercises: [
        c("She ___ a teacher.", ["am", "is", "are"], 1, "Con she se usa is."),
        c("We ___ from Peru.", ["am", "is", "are"], 2, "Con we se usa are."),
        c("I ___ 32 years old.", ["have", "am", "is"], 1, "La edad se dice con to be: I am 32 years old."),
        f("They ___ my friends.", ["are"], "Con they se usa are."),
        f("Lima ___ a big city.", ["is"], "Lima se puede reemplazar por it: it is."),
        c("He is ___ engineer.", ["a", "an", "the"], 1, "Engineer empieza con sonido de vocal: an engineer."),
        f("My name ___ Carlos.", ["is"], "My name equivale a it: is."),
        o("I am an accountant.", "Persona, verbo to be, profesión con an."),
        t("Ella es profesora.", ["She is a teacher."], "Las profesiones llevan a o an."),
        t("Somos de Perú.", ["We are from Peru."], "Con we se usa are; el origen se dice con from.")
      ],
      dictation: ["I am an accountant.", "She is a teacher.", "We are from Peru.", "My name is Carlos."],
      passage: { text: "Hello! My name is Ana. I am thirty years old. I am from Peru. I am a teacher. My husband is Luis. He is an engineer. We are very happy in Lima.",
        questions: [q("What is Ana's job?", ["She is a teacher.", "She is an engineer.", "She is an accountant."], 0), q("How old is Ana?", ["Thirteen.", "Thirty.", "Thirty-two."], 1), q("Who is Luis?", ["Her brother.", "Her teacher.", "Her husband."], 2)] },
      writing: { prompt: "Preséntate en 4 o 5 oraciones usando to be: tu nombre, tu edad, tu profesión, de dónde eres y tu estado civil.", minWords: 20,
        model: "My name is Carlos. I am 32 years old. I am an accountant. I am from Peru. I am single." },
      speaking: ["My name is Carlos.", "I am an accountant.", "I am from Peru."]
    },

    w01d2: {
      title: "To be: negativos y preguntas",
      objective: "Negar y hacer preguntas con to be, y responder con respuestas cortas.",
      explain: [
        { h: "El negativo", p: "Se añade not después de am, is o are. Las contracciones más usadas son isn't y aren't. Con I se dice I'm not.",
          ex: [{ en: "I am not a doctor.", es: "No soy médico." }, { en: "She isn't from Chile.", es: "Ella no es de Chile." }, { en: "They aren't at home.", es: "No están en casa." }] },
        { h: "Las preguntas", p: "Para preguntar, to be va delante de la persona: se invierte el orden. Aquí no se usa do ni does.",
          ex: [{ en: "Are you a student?", es: "¿Eres estudiante?" }, { en: "Is he your brother?", es: "¿Es él tu hermano?" }, { en: "Where are you from?", es: "¿De dónde eres?" }] },
        { h: "Respuestas cortas", p: "En inglés no se responde solo yes o no: se repite la persona y el verbo. En la respuesta afirmativa no se contrae.",
          ex: [{ en: "Yes, I am.", es: "Sí." }, { en: "No, she isn't.", es: "No." }, { en: "Yes, they are.", es: "Sí." }] }
      ],
      vocab: [
        { en: "student", es: "estudiante", ex: "Are you a student?" },
        { en: "doctor", es: "médico, médica", ex: "I am not a doctor." },
        { en: "lawyer", es: "abogado, abogada", ex: "Her brother is a lawyer." },
        { en: "nurse", es: "enfermero, enfermera", ex: "Rosa is a nurse." },
        { en: "friend", es: "amigo, amiga", ex: "This is my friend Rosa." },
        { en: "brother", es: "hermano", ex: "Is he your brother?" },
        { en: "sister", es: "hermana", ex: "My sister is in Lima." },
        { en: "where", es: "dónde", ex: "Where are you from?" }
      ],
      exercises: [
        c("She ___ from Chile. She is from Peru.", ["isn't", "aren't", "am not"], 0, "Con she el negativo es isn't."),
        c("___ you a student?", ["Is", "Are", "Am"], 1, "Con you se usa are, y en la pregunta va primero."),
        c("Are they your friends? — Yes, ___.", ["they're", "they are", "they is"], 1, "En la respuesta corta afirmativa no se contrae."),
        f("I ___ not a doctor. I am an accountant.", ["am"], "Con I: I am not."),
        f("___ he your brother?", ["Is"], "Con he se usa is, y en la pregunta va primero."),
        f("Where ___ you from?", ["are"], "La palabra de pregunta va primero y luego to be."),
        c("Is Lima a small city? — No, ___.", ["he isn't", "it aren't", "it isn't"], 2, "Una ciudad es it: it isn't."),
        o("Are you from Peru?", "En la pregunta, to be va antes de la persona."),
        t("No soy médico.", ["I am not a doctor."], "I am not, y la profesión con a."),
        t("¿Es ella tu hermana?", ["Is she your sister?"], "Se invierte el orden: Is she…?")
      ],
      dictation: ["I am not a student.", "Is he your brother?", "Where are you from?", "They aren't at home."],
      passage: { text: "This is my friend Rosa. She is not a teacher. She is a nurse. Rosa is from Cusco, but she is in Lima now. Her brother is a lawyer. They are not married.",
        questions: [q("What is Rosa's job?", ["She is a teacher.", "She is a nurse.", "She is a lawyer."], 1), q("Where is Rosa from?", ["Lima.", "Chile.", "Cusco."], 2), q("Is her brother a lawyer?", ["Yes, he is.", "No, he isn't.", "Yes, she is."], 0)] },
      writing: { prompt: "Escribe 3 preguntas con to be para conocer a una persona y respóndelas tú mismo. Luego escribe 2 oraciones negativas sobre ti.", minWords: 25,
        model: "Are you from Lima? Yes, I am. Are you a teacher? No, I'm not. How old are you? I am 32 years old. I am not a doctor. I am not married." },
      speaking: ["Are you a student?", "No, I'm not.", "Where are you from?"]
    },

    w01d3: {
      title: "Presente simple: I live, I work",
      objective: "Hablar de dónde vives, dónde trabajas y lo que haces, sin mezclar to be con otros verbos.",
      explain: [
        { h: "El verbo va solo", p: "Para hablar de hechos y rutinas se usa el presente simple: la persona y el verbo, sin am, is ni are. El error más común es decir «I am live». En cada oración va to be o va otro verbo, nunca los dos.",
          ex: [{ en: "I live in Lima.", es: "Vivo en Lima." }, { en: "I work in a bank.", es: "Trabajo en un banco." }, { en: "We speak Spanish.", es: "Hablamos español." }] },
        { h: "Con he, she, it el verbo lleva -s", p: "Es la única terminación del presente simple. Dos verbos cambian un poco más: have pasa a has y go pasa a goes.",
          ex: [{ en: "She lives in Barranco.", es: "Ella vive en Barranco." }, { en: "He works in an office.", es: "Él trabaja en una oficina." }, { en: "My brother has two children.", es: "Mi hermano tiene dos hijos." }] },
        { h: "¿To be o presente simple?", p: "Usa to be para decir qué eres o cómo estás: profesión, edad, origen, estado. Usa el presente simple para decir qué haces: vivir, trabajar, estudiar, hablar.",
          ex: [{ en: "I am an accountant. I work in a bank.", es: "Soy contador. Trabajo en un banco." }, { en: "She is from Cusco. She lives in Lima.", es: "Ella es de Cusco. Vive en Lima." }] }
      ],
      vocab: [
        { en: "live", es: "vivir", ex: "I live in Lima." },
        { en: "work", es: "trabajar", ex: "I work in a bank." },
        { en: "study", es: "estudiar", ex: "They study English at night." },
        { en: "speak", es: "hablar (un idioma)", ex: "We speak Spanish." },
        { en: "have", es: "tener", ex: "I have two brothers." },
        { en: "like", es: "gustar", ex: "We like our jobs." },
        { en: "bank", es: "banco", ex: "She works in a bank." },
        { en: "office", es: "oficina", ex: "He works in an office." }
      ],
      exercises: [
        c("I ___ in Lima.", ["am live", "live", "lives"], 1, "El verbo va solo, sin am."),
        c("She ___ in a bank.", ["work", "is work", "works"], 2, "Con she el verbo lleva -s."),
        c("My brother ___ two children.", ["have", "haves", "has"], 2, "Con he, she, it: have pasa a has."),
        f("We ___ (speak) Spanish.", ["speak"], "Con we el verbo no cambia."),
        f("He ___ (live) in Barranco.", ["lives"], "Con he el verbo lleva -s."),
        c("I ___ an accountant.", ["am", "work", "have"], 0, "La profesión se dice con to be."),
        c("They ___ English at night.", ["studies", "study", "are study"], 1, "Con they el verbo no cambia y va sin are."),
        o("She works in an office.", "Persona, verbo con -s y lugar."),
        t("Vivo en Lima.", ["I live in Lima."], "Sin am: I live."),
        t("Él trabaja en un banco.", ["He works in a bank."], "Con he: works.")
      ],
      dictation: ["I live in Lima.", "She works in a bank.", "We speak Spanish.", "He has two children."],
      passage: { text: "My name is Diego. I am an accountant. I work in a bank in Lima. I live in Barranco with my wife. She is a doctor. She works in a hospital. We like our jobs.",
        questions: [q("Diego works in ___.", ["a bank", "a hospital", "a school"], 0), q("Diego lives in ___.", ["Cusco", "Barranco", "Miraflores"], 1), q("His wife is ___.", ["a teacher", "an accountant", "a doctor"], 2)] },
      writing: { prompt: "Escribe 5 oraciones sobre ti: dos con to be y tres con presente simple (dónde vives, dónde trabajas y qué idiomas hablas).", minWords: 20,
        model: "I am Carlos. I am an accountant. I live in Barranco. I work in an office. I speak Spanish and I study English." },
      speaking: ["I live in Lima.", "I work in an office.", "She works in a bank."]
    },

    w01d4: {
      title: "Presente simple: negativos y preguntas",
      objective: "Negar y preguntar con do y does.",
      explain: [
        { h: "El negativo: don't y doesn't", p: "Con I, you, we, they se usa don't antes del verbo. Con he, she, it se usa doesn't, y el verbo pierde la -s.",
          ex: [{ en: "I don't work on Sundays.", es: "No trabajo los domingos." }, { en: "She doesn't live in Lima.", es: "Ella no vive en Lima." }, { en: "We don't speak French.", es: "No hablamos francés." }] },
        { h: "Las preguntas: do y does", p: "Do o does va al inicio, luego la persona y el verbo en su forma base. Las palabras como where o what van antes de do.",
          ex: [{ en: "Do you work in a bank?", es: "¿Trabajas en un banco?" }, { en: "Does he speak English?", es: "¿Él habla inglés?" }, { en: "Where do you live?", es: "¿Dónde vives?" }] },
        { h: "Respuestas cortas y un error típico", p: "Se responde con do o does, sin repetir el verbo. Y no se mezcla con to be: no se dice «Are you work?» ni «I'm not work».",
          ex: [{ en: "Do you like coffee? Yes, I do.", es: "¿Te gusta el café? Sí." }, { en: "Does he work here? No, he doesn't.", es: "¿Él trabaja aquí? No." }] }
      ],
      vocab: [
        { en: "language", es: "idioma", ex: "English is an important language." },
        { en: "English", es: "inglés", ex: "Do you speak English?" },
        { en: "Spanish", es: "español", ex: "We speak Spanish at home." },
        { en: "coffee", es: "café", ex: "He doesn't like coffee." },
        { en: "weekend", es: "fin de semana", ex: "We don't work on the weekend." },
        { en: "children", es: "hijos, niños", ex: "They don't have children." },
        { en: "wife", es: "esposa", ex: "My wife is a doctor." },
        { en: "husband", es: "esposo", ex: "Her husband works at home." }
      ],
      exercises: [
        c("I ___ work on Sundays.", ["don't", "doesn't", "am not"], 0, "Con I el negativo es don't."),
        c("She ___ live in Cusco.", ["don't", "isn't", "doesn't"], 2, "Con she el negativo es doesn't."),
        c("___ you speak English?", ["Are", "Do", "Does"], 1, "Con you la pregunta empieza con do."),
        c("___ he work in a bank?", ["Does", "Do", "Is"], 0, "Con he la pregunta empieza con does."),
        f("He doesn't ___ (like) coffee.", ["like"], "Después de doesn't el verbo va sin -s."),
        f("Where ___ you live?", ["do"], "Where va antes de do."),
        c("Do you like coffee? — Yes, ___.", ["I like", "I am", "I do"], 2, "La respuesta corta usa do."),
        o("Does she speak Spanish?", "Does, persona y verbo en forma base."),
        t("No hablo francés.", ["I don't speak French."], "I don't y el verbo."),
        t("¿Dónde trabajas?", ["Where do you work?"], "Where, do, persona y verbo.")
      ],
      dictation: ["I don't work on Sundays.", "Does she speak English?", "Where do you live?", "He doesn't like coffee."],
      passage: { text: "My husband and I live in Lima. We don't have children. I work in an office, but my husband doesn't work in an office. He works at home. On the weekend we don't work. We study English together.",
        questions: [q("Do they have children?", ["Yes, they do.", "No, they don't.", "Yes, one."], 1), q("Where does the husband work?", ["In an office.", "In a bank.", "At home."], 2), q("What do they do on the weekend?", ["They study English.", "They work.", "They travel."], 0)] },
      writing: { prompt: "Escribe 3 oraciones negativas sobre ti con don't y 2 preguntas con do para un compañero nuevo.", minWords: 20,
        model: "I don't live in Cusco. I don't speak French. I don't work on Sundays. Do you live in Lima? Where do you work?" },
      speaking: ["Do you speak English?", "I don't work on Sundays.", "Where do you live?"]
    },

    w01d5: {
      title: "Tu presentación personal completa",
      objective: "Unir to be y presente simple para presentarte con seguridad, por escrito y en voz alta.",
      explain: [
        { h: "La regla de la semana", p: "Pregúntate qué quieres decir. Si es qué eres o cómo estás, usa to be. Si es qué haces, usa el verbo solo. Nunca los dos juntos.",
          ex: [{ en: "I am 32 years old.", es: "Tengo 32 años." }, { en: "I live in Barranco.", es: "Vivo en Barranco." }, { en: "I am an accountant and I work in an office.", es: "Soy contador y trabajo en una oficina." }] },
        { h: "Unir ideas con and, but y because", p: "And suma información. But marca un contraste. Because da la razón. Con ellas tus oraciones suenan más naturales.",
          ex: [{ en: "I am from Peru and I live in Lima.", es: "Soy de Perú y vivo en Lima." }, { en: "I speak Spanish, but I don't speak French.", es: "Hablo español, pero no hablo francés." }, { en: "I study English because I like it.", es: "Estudio inglés porque me gusta." }] },
        { h: "Preguntas para conocer a alguien", p: "Estas son las preguntas que más vas a oír y usar. Fíjate cuáles van con to be y cuáles con do.",
          ex: [{ en: "What is your name?", es: "¿Cómo te llamas?" }, { en: "Where are you from?", es: "¿De dónde eres?" }, { en: "What do you do?", es: "¿A qué te dedicas?" }, { en: "Where do you live?", es: "¿Dónde vives?" }] }
      ],
      vocab: [
        { en: "Peruvian", es: "peruano, peruana", ex: "I am Peruvian." },
        { en: "from", es: "de (origen)", ex: "I am from Peru." },
        { en: "but", es: "pero", ex: "I speak Spanish, but I don't speak French." },
        { en: "because", es: "porque", ex: "I study English because I like it." },
        { en: "want", es: "querer", ex: "I want to learn English." },
        { en: "learn", es: "aprender", ex: "We learn new words every day." },
        { en: "family", es: "familia", ex: "My family lives in Lima." },
        { en: "important", es: "importante", ex: "English is important for my job." }
      ],
      exercises: [
        c("I ___ 32 years old.", ["am", "have", "do"], 0, "La edad va con to be."),
        c("I ___ in Barranco.", ["am live", "lives", "live"], 2, "Vivir es una acción: el verbo va solo."),
        c("She ___ a doctor and she ___ in a hospital.", ["works / is", "is / works", "is / work"], 1, "Profesión con is; acción con works."),
        f("What ___ you do? — I'm an accountant.", ["do"], "What do you do? pregunta por la profesión."),
        f("Where ___ you from? — I'm from Peru.", ["are"], "El origen se pregunta con to be."),
        c("I speak Spanish, ___ I don't speak French.", ["and", "because", "but"], 2, "Hay un contraste: but."),
        f("I want to learn English ___ it is important for my job.", ["because"], "Se da una razón: because."),
        o("I am from Peru and I live in Lima.", "Dos ideas unidas con and."),
        t("¿A qué te dedicas?", ["What do you do?", "What is your job?"], "La forma más natural es What do you do?"),
        t("Soy contador y trabajo en una oficina.", ["I am an accountant and I work in an office."], "To be para la profesión; verbo solo para la acción.")
      ],
      dictation: ["What do you do?", "I am from Peru and I live in Lima.", "I speak Spanish, but I don't speak French.", "I want to learn English."],
      passage: { text: "Hi, I'm Carlos. I'm thirty-two years old and I'm from Peru. I live in Barranco, in Lima. I'm an accountant and I work in an office. I speak Spanish, but I don't speak English very well. I want to learn English because it is important for my job.",
        questions: [q("How old is Carlos?", ["Twenty-two.", "Thirty-two.", "Forty-two."], 1), q("What does Carlos do?", ["He is an accountant.", "He is a teacher.", "He is a student."], 0), q("Why does he want to learn English?", ["Because he lives in Lima.", "Because he speaks French.", "Because it is important for his job."], 2)] },
      writing: { prompt: "Escribe tu presentación personal completa en 6 a 8 oraciones: nombre, edad, origen, dónde vives, profesión, dónde trabajas, idiomas y por qué quieres aprender inglés. Usa and, but y because.", minWords: 40,
        model: "My name is Carlos and I am 32 years old. I am from Peru and I live in Barranco, Lima. I am an accountant and I work in an office. I speak Spanish, but I don't speak English very well. I want to learn English because it is important for my job." },
      speaking: ["I am from Peru and I live in Lima.", "I am an accountant and I work in an office.", "I want to learn English because it is important for my job."]
    },

    w01d6: {
      title: "Práctica integrada: conocer a una persona",
      objective: "Leer un texto corto, entender los datos de una persona y escribir un texto más largo sobre alguien que conoces.",
      explain: [
        { h: "Cómo leer en inglés", p: "Lee el texto completo una vez, sin detenerte. No traduzcas palabra por palabra: busca primero quién es la persona, dónde vive y qué hace. Luego lee las preguntas y vuelve al texto para confirmar cada respuesta.", ex: [] }
      ],
      reading: { title: "My friend Lucia", text: "Lucia is my best friend. She is thirty-two years old and she is from Arequipa, but she lives in Lima now. She is an engineer and she works for a big company. She doesn't work on Saturdays or Sundays. Lucia is married. Her husband is a teacher and he works in a school. They have one child. His name is Mateo and he is four years old. Lucia speaks Spanish and English. She likes her job because it is interesting.",
        questions: [q("Where is Lucia from?", ["Lima.", "Arequipa.", "Cusco."], 1), q("What is her job?", ["She is an engineer.", "She is a teacher.", "She is a doctor."], 0), q("Does she work on Sundays?", ["Yes, she does.", "Yes, she is.", "No, she doesn't."], 2), q("How old is Mateo?", ["Two.", "Four.", "Thirty-two."], 1)] },
      vocab: [
        { en: "best friend", es: "mejor amigo, mejor amiga", ex: "Lucia is my best friend." },
        { en: "company", es: "empresa", ex: "She works for a big company." },
        { en: "school", es: "colegio, escuela", ex: "He works in a school." },
        { en: "child", es: "hijo, niño", ex: "They have one child." },
        { en: "interesting", es: "interesante", ex: "My job is interesting." },
        { en: "now", es: "ahora", ex: "She lives in Lima now." }
      ],
      exercises: [
        c("Lucia ___ from Arequipa.", ["is", "are", "does"], 0, "El origen va con to be."),
        c("She ___ in Lima now.", ["live", "lives", "is live"], 1, "Con she: lives, sin is."),
        c("She ___ work on Saturdays.", ["don't", "isn't", "doesn't"], 2, "Con she el negativo es doesn't."),
        f("Her husband ___ a teacher.", ["is"], "La profesión va con to be."),
        f("They ___ (have) one child.", ["have"], "Con they el verbo no cambia."),
        c("___ Lucia speak English? — Yes, she does.", ["Do", "Does", "Is"], 1, "Lucia equivale a she: does."),
        o("She likes her job because it is interesting.", "Because introduce la razón."),
        t("Ella trabaja para una empresa grande.", ["She works for a big company."], "El adjetivo va antes del sustantivo: big company.")
      ],
      dictation: ["Lucia is my best friend.", "She works for a big company.", "They have one child.", "She likes her job."],
      passage: { text: "This is my brother Jorge. He is forty years old. He is a lawyer and he works in an office in Miraflores. He doesn't live in Lima. He lives in Callao with his family. He has two children.",
        questions: [q("Jorge is ___.", ["a lawyer", "a doctor", "an engineer"], 0), q("He lives in ___.", ["Miraflores", "Lima", "Callao"], 2), q("He has ___ children.", ["one", "two", "four"], 1)] },
      writing: { prompt: "Describe a un familiar o amigo en 8 oraciones: nombre, edad, origen, dónde vive, profesión, dónde trabaja, su familia y algo que le gusta. Recuerda la -s con he y she.", minWords: 50,
        model: "My sister is Maria. She is twenty-eight years old. She is from Lima and she lives in Surco. She is a nurse and she works in a hospital. She doesn't work on Sundays. She is married and she has one child. She speaks Spanish and she studies English. She likes her job because it is important." },
      speaking: ["She is thirty-two years old.", "She works for a big company.", "She doesn't work on Sundays."]
    },

    w01d7: {
      title: "Repaso y mini examen de la semana 1",
      objective: "Comprobar que dominas to be y el presente simple antes de pasar a la semana 2. Necesitas 70 % o más.",
      explain: [
        { h: "To be", p: "Am, is, are para decir qué eres o cómo estás. El negativo lleva not. La pregunta invierte el orden.",
          ex: [{ en: "I am an accountant.", es: "Soy contador." }, { en: "She isn't from Chile.", es: "Ella no es de Chile." }, { en: "Are you a student?", es: "¿Eres estudiante?" }] },
        { h: "Presente simple", p: "El verbo solo para decir qué haces, con -s en he, she, it. El negativo va con don't o doesn't. La pregunta va con do o does.",
          ex: [{ en: "He works in a bank.", es: "Él trabaja en un banco." }, { en: "I don't speak French.", es: "No hablo francés." }, { en: "Where do you live?", es: "¿Dónde vives?" }] }
      ],
      vocab: [],
      exercises: [
        c("I ___ an accountant.", ["am", "is", "are"], 0, "Con I: am."),
        c("My sister ___ a nurse.", ["am", "is", "are"], 1, "My sister equivale a she: is."),
        c("We ___ from Peru.", ["am", "is", "are"], 2, "Con we: are."),
        c("He is ___ engineer.", ["a", "an", "the"], 1, "Sonido de vocal: an."),
        c("I ___ 32 years old.", ["have", "am", "do"], 1, "La edad va con to be."),
        c("She ___ in Lima.", ["live", "is live", "lives"], 2, "Con she: lives."),
        c("I ___ in an office.", ["work", "works", "am work"], 0, "El verbo va solo."),
        c("They ___ speak French.", ["doesn't", "don't", "aren't"], 1, "Con they: don't."),
        c("He ___ like coffee.", ["doesn't", "don't", "isn't"], 0, "Con he: doesn't."),
        c("___ you from Peru?", ["Do", "Does", "Are"], 2, "El origen se pregunta con to be."),
        c("___ she work in a bank?", ["Is", "Does", "Do"], 1, "Una acción con she: does."),
        c("Do you speak English? — Yes, ___.", ["I do", "I am", "I speak"], 0, "Respuesta corta con do."),
        f("Where ___ you live?", ["do"], "Acción: do."),
        f("Where ___ you from?", ["are"], "Origen: to be."),
        f("My brother ___ (have) two children.", ["has"], "Con he: has."),
        f("She doesn't ___ (work) on Sundays.", ["work"], "Después de doesn't, el verbo va sin -s."),
        o("I am not a doctor.", "Not va después de am."),
        o("Does he live in Lima?", "Does, persona y verbo en forma base."),
        t("Vivo en Lima y trabajo en un banco.", ["I live in Lima and I work in a bank."], "Dos acciones: verbos solos."),
        t("Ella no es profesora.", ["She is not a teacher."], "To be en negativo y la profesión con a.")
      ],
      dictation: ["I am an accountant.", "She lives in Lima.", "We don't speak French.", "Where do you work?", "He is not a student."],
      passage: { text: "Hello, I am Sofia. I am twenty-nine years old and I am from Trujillo. I live in Lima with my sister. I am a nurse and I work in a hospital. My sister doesn't work. She is a student. We speak Spanish and we study English on Saturdays.",
        questions: [q("Where is Sofia from?", ["Lima.", "Trujillo.", "Cusco."], 1), q("What does Sofia do?", ["She is a student.", "She is a teacher.", "She is a nurse."], 2), q("When do they study English?", ["On Saturdays.", "On Sundays.", "Every day."], 0)] },
      writing: { prompt: "Escribe tu presentación personal final sin mirar tus textos anteriores: 6 a 8 oraciones con to be, presente simple, una oración negativa y la razón por la que estudias inglés.", minWords: 40,
        model: "My name is Carlos and I am 32 years old. I am from Peru and I live in Barranco. I am an accountant and I work in an office. I don't work on Sundays. I speak Spanish, but I don't speak English very well. I study English because it is important for my job." },
      speaking: ["I am an accountant and I work in an office.", "She doesn't live in Lima.", "Where do you work?"]
    }
  };

  // Última semana con sesiones escritas: la 1 está aquí y las demás en semanas/NN.txt
  var READY = 4;

  return { READY: READY, PHASES: PHASES, FOCUS: FOCUS, WEEKS: WEEKS, LESSONS: LESSONS };
})();
