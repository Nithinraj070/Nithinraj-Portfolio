// Non-musical interface foley. No audio context, assets or requests until opt-in.
(() => {
  const control = document.getElementById("audio");
  let context,
    bus,
    buffer,
    wind,
    active = false;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    control.hidden = true;
    return;
  }
  function noise(freq, gain, seconds, type = "bandpass", offset = 0) {
    const start = context.currentTime + offset;
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      volume = context.createGain();
    filter.type = type;
    filter.frequency.value = freq;
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter).connect(volume).connect(bus);
    if (seconds) {
      volume.gain.value = 0.0001;
      volume.gain.exponentialRampToValueAtTime(gain, start + seconds * 0.28);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      filter.frequency.exponentialRampToValueAtTime(
        freq * 0.46,
        start + seconds,
      );
    } else volume.gain.value = gain;
    source.start(start, Math.random());
    if (seconds) source.stop(start + seconds + 0.05);
    return filter;
  }
  function init() {
    context = new Context();
    bus = context.createGain();
    bus.gain.value = 0.0001;
    bus.connect(context.destination);
    buffer = context.createBuffer(
      1,
      context.sampleRate * 5,
      context.sampleRate,
    );
    const raw = buffer.getChannelData(0);
    for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
    wind = noise(350, 0.19, 0, "lowpass");
    const breeze = context.createOscillator(),
      amount = context.createGain();
    breeze.frequency.value = 0.093;
    amount.gain.value = 115;
    breeze.connect(amount).connect(wind.frequency);
    breeze.start();
  }
  const refresh = () => {
    if (!context) return;
    const playing = active && !document.hidden;
    bus.gain.setTargetAtTime(playing ? 0.57 : 0, context.currentTime, 0.07);
    if (playing)
      context.resume().catch(() => {
        active = false;
        state();
      });
    else
      setTimeout(() => {
        if (!active || document.hidden) context.suspend();
      }, 400);
  };
  function state() {
    control.setAttribute("aria-pressed", active);
    control.querySelector("b").textContent = active ? "Sound on" : "Sound off";
  }
  control.onclick = () => {
    try {
      if (!context) init();
      active = !active;
      state();
      refresh();
      if (active) window.skyCue("wind");
    } catch {
      active = false;
      state();
      refresh();
      control.disabled = true;
      control.querySelector("b").textContent = "Audio unavailable";
    }
  };
  document.addEventListener("visibilitychange", refresh);
  let last = -1;
  window.skyCue = (type) => {
    if (!active || document.hidden || !context) return;
    const now = context.currentTime;
    if (now - last < 0.07) return;
    last = now;
    switch (type) {
      case "page":
        noise(3600, 0.15, 0.24);
        noise(1500, 0.18, 0.19, "bandpass", 0.09);
        break;
      case "wind":
        noise(490, 0.23, 1.72, "lowpass");
        break;
      case "fold":
        noise(4000, 0.14, 0.18);
        noise(2800, 0.15, 0.18, "bandpass", 0.22);
        noise(920, 0.24, 1.2, "lowpass", 0.4);
        break;
      case "star": {
        // A short, resonant glass tap.
        const filter = noise(2480, 0.046, 0.16);
        filter.Q.value = 40;
        break;
      }
      case "complete":
        noise(890, 0.19, 1.18, "lowpass");
        break;
      default:
        noise(1100, 0.22, 0.068);
    }
  };
  document.addEventListener("click", (e) => {
    if (
      e.target.closest(
        ".switch button,#answers button,#try button,.world-stage button,summary",
      )
    )
      window.skyCue("press");
  });
})();
