(function attachSoundModule(global) {
  "use strict";

  const MucGame = (global.MucGame = global.MucGame || {});

  let audioCtx = null;
  let muted = false;

  /**
   * Lazily initializes Web Audio API context on user interaction.
   * @returns {AudioContext|null}
   */
  function getContext() {
    if (muted) return null;
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Plays a single synthesized tone with smooth envelope.
   */
  function playTone({ freq, endFreq = null, duration = 0.12, type = "sine", volume = 0.18, delay = 0 }) {
    const ctx = getContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /**
   * Light suspenseful tiptoe tick when spotlight hops between students.
   */
  function playTiptoe(stepIndex) {
    const scale = [330, 370, 392, 440, 494, 523];
    const freq = scale[stepIndex % scale.length];
    playTone({ freq, duration: 0.075, type: "triangle", volume: 0.12 });
  }

  /**
   * Low alert rumble when Mực starts stirring in sleep.
   */
  function playStir() {
    playTone({ freq: 180, endFreq: 240, duration: 0.22, type: "sawtooth", volume: 0.09 });
  }

  /**
   * Hilarious rubber chicken squeak right before Mực wakes up.
   */
  function playSqueak() {
    playTone({ freq: 1150, endFreq: 680, duration: 0.24, type: "sawtooth", volume: 0.16 });
  }

  /**
   * Fast rhythmic scramble sound during the chase phase.
   */
  function playChaseStep(stepIndex) {
    const notes = [523, 587, 659, 698, 784, 659];
    const freq = notes[stepIndex % notes.length];
    playTone({ freq, duration: 0.09, type: "square", volume: 0.07 });
    if (stepIndex % 3 === 0) {
      playTone({ freq: 410, endFreq: 190, duration: 0.11, type: "sawtooth", volume: 0.14, delay: 0.04 });
    }
  }

  /**
   * Playful double dog bark ("Gâu! Gâu!") synthesized with pitch drops.
   */
  function playBark() {
    playTone({ freq: 420, endFreq: 170, duration: 0.14, type: "sawtooth", volume: 0.22, delay: 0 });
    playTone({ freq: 460, endFreq: 185, duration: 0.17, type: "sawtooth", volume: 0.24, delay: 0.17 });
  }

  /**
   * Short noise burst helper for comic pop & sneeze effects.
   */
  function playNoiseBurst({ duration = 0.16, filterFreq = 900, volume = 0.22, delay = 0 }) {
    const ctx = getContext();
    if (!ctx) return;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const startTime = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
  }

  /**
   * Sleepy dog sniff when tempted by bone or feather.
   */
  function playSniff() {
    playNoiseBurst({ duration: 0.08, filterFreq: 1600, volume: 0.09, delay: 0 });
    playNoiseBurst({ duration: 0.08, filterFreq: 1800, volume: 0.1, delay: 0.13 });
  }

  /**
   * Cartoon sneeze ("Ắt-chù!") blowing away the teaser.
   */
  function playSneeze() {
    playTone({ freq: 240, endFreq: 520, duration: 0.14, type: "triangle", volume: 0.14, delay: 0 });
    playNoiseBurst({ duration: 0.24, filterFreq: 1200, volume: 0.26, delay: 0.12 });
    playTone({ freq: 620, endFreq: 140, duration: 0.2, type: "sawtooth", volume: 0.18, delay: 0.12 });
  }

  /**
   * Balloon pop ("BÙM!") right next to Mực.
   */
  function playPop() {
    playTone({ freq: 220, endFreq: 55, duration: 0.14, type: "sine", volume: 0.28, delay: 0 });
    playNoiseBurst({ duration: 0.18, filterFreq: 850, volume: 0.3, delay: 0 });
  }

  /**
   * Comic spring boing when teasing/yanking the bone.
   */
  function playBoing() {
    playTone({ freq: 210, endFreq: 680, duration: 0.24, type: "sine", volume: 0.18, delay: 0 });
  }

  /**
   * Soccer kick thump + whoosh.
   */
  function playKick() {
    playTone({ freq: 180, endFreq: 55, duration: 0.13, type: "triangle", volume: 0.28, delay: 0 });
    playNoiseBurst({ duration: 0.1, filterFreq: 1400, volume: 0.12, delay: 0.02 });
  }

  /**
   * Cartoon impact ("BỘP!" / "CỐP!") when ball or pebble hits Mực.
   */
  function playBonk() {
    playTone({ freq: 340, endFreq: 90, duration: 0.16, type: "sine", volume: 0.3, delay: 0 });
    playNoiseBurst({ duration: 0.11, filterFreq: 700, volume: 0.22, delay: 0 });
  }

  /**
   * Surprised dog yelp ("ÁO!!") when someone lands on Mực's tail.
   */
  function playYelp() {
    playTone({ freq: 620, endFreq: 920, duration: 0.1, type: "sawtooth", volume: 0.2, delay: 0 });
    playTone({ freq: 880, endFreq: 320, duration: 0.18, type: "sawtooth", volume: 0.22, delay: 0.09 });
  }

  /**
   * Cheerful celebration arpeggio when a student is caught.
   */
  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone({
        freq,
        duration: idx === notes.length - 1 ? 0.36 : 0.14,
        type: "triangle",
        volume: 0.18,
        delay: idx * 0.085,
      });
    });
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
  }

  function isMuted() {
    return muted;
  }

  MucGame.Sound = {
    playTiptoe,
    playStir,
    playSqueak,
    playSniff,
    playSneeze,
    playPop,
    playBoing,
    playKick,
    playBonk,
    playYelp,
    playChaseStep,
    playBark,
    playWin,
    setMuted,
    isMuted,
  };
})(window);
