"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines } from "lucide-react";

export function Ambience() {
  const ctx = useRef<AudioContext | null>(null);
  const [playing, set] = useState(false);

  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );

  async function toggle() {
    if (!ctx.current) {
      const ac = new AudioContext();
      ctx.current = ac;
      const gain = ac.createGain();
      gain.gain.value = 0;
      gain.connect(ac.destination);
      for (const hz of [55, 82.41, 110, 110.17, 164.81, 220.3]) {
        const osc = ac.createOscillator();
        osc.frequency.value = hz;
        osc.connect(gain);
        osc.start();
      }
      gain.gain.linearRampToValueAtTime(0.023, ac.currentTime + 2.2);
    }
    if (playing) await ctx.current.suspend();
    else await ctx.current.resume();
    set(!playing);
  }

  return (
    <button
      className="sound mono"
      onClick={toggle}
      aria-pressed={playing}
      data-cursor="AUDIO"
    >
      <AudioLines size={18} /> Sound {playing ? "on" : "off"}
    </button>
  );
}

export function LocalTime() {
  const [time, set] = useState("");
  useEffect(() => {
    const tick = () =>
      set(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      );
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, []);
  return <span>{time} IST</span>;
}
