// Banco de "Rima la palabra": familias de rima consonante (todas las palabras de una familia riman igual
// desde la vocal tónica, con pronunciación de México). La primera palabra de cada familia es el "ancla".
// Lo revisa validar.js con el mismo analizador del juego Batalla (batalla/fuente/rima.js).
// Nivel 1 = terminaciones comunes · 2 = menos obvias · 3 = esdrújulas y familias cortas.
(function (root) {
  const FAMILIAS = {
    1: {
      ado: 'pasado,cansado,olvidado,pesado,callado,soldado,mojado,parado,quemado,cuidado',
      on: 'canción,corazón,razón,pasión,montón,balón,perdón,ratón,jabón,callejón',
      ento: 'momento,lamento,cemento,talento,cuento,viento,intento,aliento,sustento,invento',
      ura: 'locura,altura,cultura,basura,tortura,cintura,dulzura,figura,armadura,criatura',
      ero: 'dinero,primero,sincero,guerrero,sombrero,tablero,cartero,agujero,verdadero,llavero',
      ida: 'vida,herida,salida,comida,medida,querida,bebida,partida,perdida,bienvenida',
      ente: 'gente,mente,presente,frente,diente,puente,caliente,valiente,serpiente,corriente',
      ar: 'mar,cantar,lugar,hogar,soñar,bailar,altar,collar,jugar,olvidar',
      or: 'amor,dolor,mejor,calor,color,sabor,temor,motor,rumor,señor',
      ia: 'poesía,día,energía,policía,alegría,fantasía,mía,tía,armonía,compañía',
      ada: 'madrugada,nada,mirada,espada,llegada,jugada,almohada,callada,entrada,temporada',
      ito: 'grito,mito,poquito,bonito,infinito,delito,maldito,chiquito,apetito,distrito',
    },
    2: {
      ismo: 'abismo,mismo,realismo,turismo,cinismo,sismo,bautismo,machismo,optimismo,racismo',
      oria: 'memoria,historia,gloria,victoria,euforia,trayectoria,noria,zanahoria,escapatoria,convocatoria',
      ancia: 'distancia,infancia,ganancia,arrogancia,elegancia,fragancia,constancia,sustancia,tolerancia,ambulancia',
      echo: 'pecho,derecho,techo,hecho,trecho,despecho,estrecho,provecho,satisfecho,acecho',
      erte: 'suerte,muerte,fuerte,verte,perderte,quererte,convencerte,conocerte,inerte,detenerte',
      aje: 'viaje,coraje,mensaje,paisaje,lenguaje,traje,equipaje,homenaje,salvaje,aterrizaje',
      oso: 'peligroso,famoso,orgulloso,misterioso,curioso,glorioso,celoso,oso,poderoso,nervioso',
      al: 'final,carnal,real,señal,cristal,metal,rival,ritual,criminal,animal',
      ino: 'destino,camino,vecino,asesino,divino,molino,padrino,pepino,latino,inquilino',
      ante: 'gigante,elegante,diamante,delante,brillante,cantante,amante,instante,constante,volante',
      eza: 'cabeza,tristeza,pobreza,belleza,firmeza,grandeza,certeza,pereza,nobleza,cerveza',
      eno: 'sueño,dueño,pequeño,empeño,diseño,risueño,norteño,leño,enseño,sureño',
    },
    3: {
      atico: 'fanático,automático,dramático,simpático,problemático,sistemático,matemático,carismático,enigmático,aromático',
      ogico: 'lógico,psicológico,tecnológico,ecológico,mitológico,cronológico,biológico,patológico,ideológico,astrológico',
      etico: 'poético,magnético,patético,energético,profético,atlético,estético,frenético,sintético,genético',
      omico: 'cómico,económico,atómico,astronómico,gastronómico,anatómico,agronómico,ergonómico',
      astico: 'fantástico,plástico,drástico,elástico,sarcástico,gimnástico,entusiástico,monástico',
      ifico: 'pacífico,específico,magnífico,terrorífico,prolífico,científico,honorífico,frigorífico',
      erica: 'América,histérica,genérica,quimérica,esférica,numérica,colérica,atmosférica',
      az: 'paz,capaz,voraz,audaz,eficaz,tenaz,disfraz,antifaz,sagaz,rapaz',
      onico: 'irónico,crónico,armónico,electrónico,icónico,sinfónico,platónico,telefónico,supersónico,histriónico',
      istico: 'artístico,místico,turístico,estadístico,lingüístico,futurístico,característico,periodístico,humorístico',
      antico: 'romántico,atlántico,semántico,gigántico,cuántico,pedántico,trasatlántico,nigromántico',
      itico: 'político,crítico,analítico,paralítico,raquítico,mítico,monolítico,catalítico',
    },
  };
  // Episodios de los reels: misma ronda que vio la gente en Facebook (?ep=<id>). Cada fila = una familia.
  // tiempos = cuántos tiempos dura cada palabra en el video (opción "Como el reel"; 4 = una por compás).
  // Con 4/8/16 palabras el episodio usa esa cadencia y solo las primeras familias.
  // libre: true = formato "¿Aguantas 32 barras?": una palabra suelta cada 4 compases (no son familias
  //   de rima; cada fila trae 1 palabra y el jugador rima con ella sus 4 barras). Solo "Como el reel".
  // beat = beat de la casa más parecido al del video (provisional hasta tener el loop del reel).
  // beatReel: true = ese beat SÍ es el del video; sin esto el hub avisa «Beat alternativo».
  // Las palabras salen de los datos del reel en Drive (codex/proyecto/props/*.json, 21 dic 2026).
  const EPISODIOS = {
    calavera: { nombre: 'Rima la palabra con MC Calavera', nivel: 2, tiempos: 4, familias: [
      ['abismo', 'mismo', 'cinismo', 'sismo'], ['locura', 'altura', 'basura', 'armadura'],
      ['momento', 'cemento', 'talento', 'viento'], ['madrugada', 'mirada', 'espada', 'nada'],
    ] },
    // Reel "¿Aguantas 32 barras?" · Dusty Breakbeat 87 BPM (props/rima-32.json)
    'rima-32-calavera': { nombre: '¿Aguantas 32 barras?', nivel: 1, tiempos: 16, libre: true, beat: 'vinyl-battle', familias: [
      ['fuego'], ['calle'], ['sueño'], ['vida'], ['miedo'], ['barrio'], ['corazón'], ['libertad'],
    ] },
    // Reel "¿Aguantas 32 barras?" versión Trapsoul · 75 BPM (props/trapsoul.json)
    'rima-trapsoul': { nombre: '¿Aguantas 32 barras? · Trapsoul', nivel: 1, tiempos: 16, libre: true, beat: 'guitar-loop', familias: [
      ['luna'], ['beso'], ['distancia'], ['frío'], ['silencio'], ['herida'], ['perdón'], ['amanecer'],
    ] },
  };
  // Cómo se escribe la terminación de cada familia en pantalla ("rima en -ón").
  const TERM = { on: 'ón', ia: 'ía', eno: 'eño', atico: 'ático', ogico: 'ógico', etico: 'ético', omico: 'ómico', astico: 'ástico', ifico: 'ífico', erica: 'érica', onico: 'ónico', istico: 'ístico', antico: 'ántico', itico: 'ítico' };
  const terminacion = palabra => {
    const w = String(palabra).toLowerCase();
    for (const nv of Object.values(FAMILIAS)) for (const [id, l] of Object.entries(nv))
      if (l.split(',').some(x => x.trim().toLowerCase() === w)) return '-' + (TERM[id] || id);
    return '';
  };
  const api = { FAMILIAS, EPISODIOS, TERM, terminacion };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RimaPalabras = api;
})(this);
