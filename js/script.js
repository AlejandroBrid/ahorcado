'use strict';

class JuegoAhorcado {
  constructor() {
    // Elementos del DOM
    this.btnJugar = document.getElementById('jugar');
    this.btnMute = document.getElementById('mute');
    this.popup = document.getElementById('popup');
    this.popupMensaje = document.getElementById('popupMensaje');
    this.btnReiniciar = document.getElementById('reiniciar');
    this.btnContinuar = document.getElementById('continuar');
    this.palabraHtml = document.getElementById('palabra');
    this.letrasBtn = document.querySelectorAll('#letras button');
    this.intentosRestantes = document.getElementById('vidas');
    this.imagenAhorcado = document.querySelector('img');
    this.selectorCategoria = document.getElementById('categoria');
    
    // Elementos de Estadísticas
    this.uiRacha = document.getElementById('racha');
    this.uiMejorRacha = document.getElementById('mejor-racha');
    this.uiVictorias = document.getElementById('victorias');
    this.uiDerrotas = document.getElementById('derrotas');

    // Estado del juego
    this.palabra = '';
    this.letrasAdivinadas = [];
    this.intentos = 6;
    this.fallos = 0;
    this.categoriaActual = 'animales';
    this.isMuted = false;

    // Datos
    this.palabras = {
      animales: [
        'elefante', 'perro', 'gato', 'jirafa', 'tigre', 'mono', 'cebra', 'tortuga',
        'cocodrilo', 'pinguino', 'oso', 'ballena', 'delfin', 'loro', 'canguro', 'camello', 'ardilla',
        'castor', 'camaleon', 'raton', 'hamster', 'gallina', 'pato', 'vaca', 'oveja', 'caballo',
        'cerdo', 'conejo', 'tiburon', 'abeja', 'mariposa', 'mosquito', 'gusano', 'mosca',
        'rana', 'lagarto', 'gaviota', 'aguila', 'pajaro', 'tucan', 'colibri', 'sapo'
      ],
      frutas: [
        'banana', 'manzana', 'platano', 'naranja', 'sandia', 'uva', 'fresa', 'melon', 'piña', 'mango', 'limon',
        'cereza', 'papaya', 'kiwi', 'pera', 'frambuesa', 'mandarina', 'granada', 'ciruela', 'arandano',
        'melocoton', 'coco', 'guayaba', 'higo', 'membrillo', 'pomelo', 'maracuya', 'nectarina', 'morera',
        'durazno'
      ],
      paises: [
        'españa', 'mexico', 'argentina', 'colombia', 'peru', 'chile', 'venezuela', 'ecuador', 'bolivia',
        'uruguay', 'paraguay', 'brasil', 'portugal', 'francia', 'italia', 'alemania', 'inglaterra',
        'rusia', 'china', 'japon', 'india', 'australia', 'canada', 'estados unidos', 'egipto', 'marruecos'
      ],
      objetos: [
        'silla', 'mesa', 'computadora', 'telefono', 'reloj', 'lampara', 'libro', 'cuaderno', 'lapiz',
        'boligrafo', 'mochila', 'cama', 'armario', 'espejo', 'ventana', 'puerta', 'televisor', 'radio',
        'camara', 'guitarra', 'piano', 'bateria', 'violin', 'flauta', 'trompeta', 'bicicleta', 'coche',
        'moto', 'avion', 'barco', 'tren', 'autobus'
      ]
    };

    // Cargar estadísticas
    // Cargar estadísticas
    try {
      this.stats = JSON.parse(localStorage.getItem('ahorcadoStats')) || {
        racha: 0,
        mejorRacha: 0,
        victorias: 0,
        derrotas: 0
      };
    } catch (e) {
      console.error("Error cargando estadísticas, reiniciando:", e);
      this.stats = { racha: 0, mejorRacha: 0, victorias: 0, derrotas: 0 };
    }

    // Inicializar sonidos
    this.inicializarSonidos();
    
    // Inicializar eventos
    this.inicializarEventos();
    
    // Actualizar UI inicial
    this.actualizarStatsUI();
  }

  inicializarSonidos() {
    try {
      this.sonidoCorrecto = new Audio('./sonidos/correct.mp3');
      this.sonidoIncorrecto = new Audio('./sonidos/wrong.mp3');
      this.sonidoGanar = new Audio('./sonidos/win.mp3');
      this.sonidoPerder = new Audio('./sonidos/lose.mp3');
    } catch (error) {
      console.warn("No se pudieron cargar los sonidos:", error);
    }
  }

  inicializarEventos() {
    this.btnJugar.addEventListener('click', () => this.iniciar());
    this.btnReiniciar.addEventListener('click', () => this.reiniciar());
    this.btnContinuar.addEventListener('click', () => this.cerrarPopup());
    
    this.selectorCategoria.addEventListener('change', (e) => {
      this.categoriaActual = e.target.value;
      this.iniciar();
    });

    this.btnMute.addEventListener('click', () => this.toggleMute());
    
    // Botón de pista
    this.btnPista = document.getElementById('pista');
    this.btnPista.addEventListener('click', () => this.usarPista());

    // Teclado físico
    document.addEventListener('keydown', (e) => {
      if (!this.palabra || this.popup.style.display === 'flex') return;
      
      const letra = e.key.toUpperCase();
      if (/^[A-ZÑ]$/.test(letra)) {
        const btn = Array.from(this.letrasBtn).find(b => b.textContent === letra);
        if (btn && !btn.disabled) {
          // Feedback visual
          btn.classList.add('simular-click');
          setTimeout(() => btn.classList.remove('simular-click'), 150);
          
          this.verificarLetra(btn);
        }
      }
    });

    // Botones virtuales
    this.letrasBtn.forEach((btn) => {
      btn.addEventListener('click', (e) => this.verificarLetra(e.target));
    });
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    this.btnMute.textContent = this.isMuted ? '🔇' : '🔊';
    this.btnMute.title = this.isMuted ? 'Activar sonidos' : 'Silenciar sonidos';
  }

  reproducirSonido(audio) {
    if (!audio || this.isMuted) return;
    audio.currentTime = 0;
    audio.play().catch(e => console.log("Error reproduciendo sonido:", e));
  }

  actualizarStatsUI() {
    this.uiRacha.textContent = this.stats.racha;
    this.uiMejorRacha.textContent = this.stats.mejorRacha;
    this.uiVictorias.textContent = this.stats.victorias;
    this.uiDerrotas.textContent = this.stats.derrotas;
  }

  guardarStats() {
    localStorage.setItem('ahorcadoStats', JSON.stringify(this.stats));
    this.actualizarStatsUI();
  }

  mostrarPopup(mensaje, tipo = 'derrota') {
    this.popupMensaje.textContent = mensaje;
    
    // Resetear botones
    this.btnReiniciar.style.display = 'none';
    this.btnContinuar.style.display = 'none';
    this.popup.classList.remove('popupGanador');

    if (tipo === 'victoria') {
      this.popup.classList.add('popupGanador');
      this.btnReiniciar.style.display = 'block';
    } else if (tipo === 'derrota') {
      this.btnReiniciar.style.display = 'block';
    } else if (tipo === 'aviso') {
      this.btnContinuar.style.display = 'block';
    } else if (tipo === 'aviso-temporal') {
      setTimeout(() => this.cerrarPopup(), 1500);
    }

    this.popup.style.display = 'flex';
    
    // Mover foco al botón visible del popup
    if (this.btnReiniciar.style.display !== 'none') {
      this.btnReiniciar.focus();
    } else if (this.btnContinuar.style.display !== 'none') {
      this.btnContinuar.focus();
    }
  }

  cerrarPopup() {
    this.popup.style.display = 'none';
    // Devolver foco al juego si no ha terminado
    if (this.intentos > 0 && this.palabraHtml.textContent.includes('_')) {
       const primerBoton = Array.from(this.letrasBtn).find(b => !b.disabled);
       if (primerBoton) primerBoton.focus();
    } else {
       this.btnJugar.focus();
    }
  }

  reiniciar() {
    this.cerrarPopup();
    this.iniciar();
  }

  iniciar() {
    // Resetear variables
    this.intentos = 6;
    this.fallos = 0;
    this.letrasAdivinadas = [];
    this.pistasUsadas = 0;
    
    const palabrasCategoria = this.palabras[this.categoriaActual];
    if (!palabrasCategoria || palabrasCategoria.length === 0) {
      console.error(`Error: La categoría '${this.categoriaActual}' no existe o está vacía.`);
      this.mostrarPopup('Error cargando palabras. Intenta otra categoría.', 'aviso');
      return;
    }

    this.palabra = palabrasCategoria[Math.floor(Math.random() * palabrasCategoria.length)];
    this.palabra = this.palabra.toUpperCase();

    // Resetear UI
    this.btnJugar.disabled = true;
    document.querySelector('h2').style.display = 'block';
    this.intentosRestantes.innerHTML = this.intentos;
    this.imagenAhorcado.setAttribute('src', './imagenes/ahorcado.png');
    
    // Resetear botones
    this.letrasBtn.forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove('teclaCorrecta', 'teclaErronea', 'simular-click');
    });
    
    // Habilitar botón de pista
    if (this.btnPista) this.btnPista.disabled = false;

    this.mostrarPalabra();
    
    // Mover foco al primer botón de letra disponible para facilitar navegación por teclado
    const primerBoton = this.letrasBtn[0];
    if (primerBoton) primerBoton.focus();
  }

  usarPista() {
    if (this.intentos <= 1) {
      this.mostrarPopup("¡No tienes suficientes vidas para usar una pista!", 'aviso');
      return;
    }

    const maxPistas = Math.floor(this.palabra.length / 2);
    if (this.pistasUsadas >= maxPistas) {
      this.mostrarPopup(`¡Solo puedes usar ${maxPistas} pistas para esta palabra!`, 'aviso-temporal');
      return;
    }

    // Encontrar letras no adivinadas y contar sus frecuencias
    const frecuencias = {};
    const letrasPendientes = [];

    for (const letra of this.palabra) {
      if (!this.letrasAdivinadas.includes(letra)) {
        if (!frecuencias[letra]) {
          frecuencias[letra] = 0;
          letrasPendientes.push(letra);
        }
        frecuencias[letra]++;
      }
    }

    if (letrasPendientes.length === 0) return;

    // Encontrar la frecuencia mínima
    let minFrecuencia = Infinity;
    for (const letra of letrasPendientes) {
      if (frecuencias[letra] < minFrecuencia) {
        minFrecuencia = frecuencias[letra];
      }
    }

    // Filtrar candidatos que tengan la frecuencia mínima
    const candidatos = letrasPendientes.filter(letra => frecuencias[letra] === minFrecuencia);

    // Elegir una letra aleatoria de los candidatos
    const letraPista = candidatos[Math.floor(Math.random() * candidatos.length)];

    // Incrementar contador de pistas
    this.pistasUsadas++;

    // Restar una vida
    this.intentos--;
    this.fallos++; // Aumentar fallos para actualizar el dibujo
    this.intentosRestantes.innerHTML = this.intentos;
    this.mostrarImagenAhorcado(); // Actualizar imagen por perder vida

    // Simular que se adivinó la letra (sin sumar puntos de racha extra, pero cuenta como acierto)
    const btn = Array.from(this.letrasBtn).find(b => b.textContent === letraPista);
    if (btn) {
      this.verificarLetra(btn);
    }
  }

  mostrarPalabra() {
    let palabraOculta = '';
    for (let i = 0; i < this.palabra.length; i++) {
      if (this.letrasAdivinadas.includes(this.palabra[i])) {
        palabraOculta += this.palabra[i] + ' ';
      } else {
        palabraOculta += '_ ';
      }
    }
    this.palabraHtml.textContent = palabraOculta.trim();
  }

  mostrarImagenAhorcado() {
    if (this.fallos <= 6) {
        this.imagenAhorcado.setAttribute('src', `./imagenes/ahorcado0${this.fallos}.png`);
    }
  }

  deshabilitarBotonesLetras() {
    this.letrasBtn.forEach((btn) => {
      btn.disabled = true;
    });
  }

  verificarLetra(target) {
    if (!this.palabra) return;

    const letra = target.textContent.toUpperCase();

    if (this.letrasAdivinadas.includes(letra)) {
      return;
    }

    target.disabled = true;

    if (this.palabra.includes(letra)) {
      this.letrasAdivinadas.push(letra);
      target.classList.add('teclaCorrecta');
      this.reproducirSonido(this.sonidoCorrecto);
    } else {
      this.intentos--;
      this.fallos++;
      this.intentosRestantes.innerHTML = this.intentos;
      this.mostrarImagenAhorcado();
      target.classList.add('teclaErronea');
      this.reproducirSonido(this.sonidoIncorrecto);
      
      // Efecto Shake
      document.body.classList.add('shake');
      setTimeout(() => {
        document.body.classList.remove('shake');
      }, 500);
    }

    this.mostrarPalabra();

    // Verificar condiciones de victoria/derrota
    const palabraActual = this.palabraHtml.textContent.replace(/ /g, '');
    
    if (this.intentos === 0) {
      this.reproducirSonido(this.sonidoPerder);
      
      // Actualizar estadísticas (Derrota)
      this.stats.racha = 0;
      this.stats.derrotas++;
      this.guardarStats();

      this.mostrarPopup('¡Has perdido! La palabra era: ' + this.palabra, 'derrota');
      this.deshabilitarBotonesLetras();
      this.btnJugar.disabled = false;
    } else if (!palabraActual.includes('_')) {
      this.reproducirSonido(this.sonidoGanar);
      
      // Actualizar estadísticas (Victoria)
      this.stats.racha++;
      this.stats.victorias++;
      if (this.stats.racha > this.stats.mejorRacha) {
        this.stats.mejorRacha = this.stats.racha;
      }
      this.guardarStats();

      // Efecto Confeti
      if (typeof confetti === 'function') {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
      this.mostrarPopup('¡Has ganado! La palabra es: ' + this.palabra, 'victoria');
      this.deshabilitarBotonesLetras();
      this.btnJugar.disabled = false;
    }
  }
}

// Iniciar el juego
const juego = new JuegoAhorcado();
