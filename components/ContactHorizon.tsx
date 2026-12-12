"use client";

import { useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Globe2 } from "lucide-react";
import { profile } from "@/data/profile";
import { LocalTime } from "./Story";

export function ContactHorizon() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback if clipboard unavailable
    }
  };

  return (
    <footer className="section contact-horizon" id="contact">
      <div className="contact-inner">
        <span className="eyebrow">07 / Final horizon</span>
        <h2 className="contact-display" data-contact-title>
          Let’s talk<span className="slash">.</span>
        </h2>

        <div className="contact-portal">
          <a
            className="contact-email magnetic"
            href={`mailto:${profile.email}`}
            data-cursor="MAIL"
          >
            <span>{profile.email}</span>
            <ArrowUpRight size={34} />
          </a>

          <button
            type="button"
            className="ghost-pill magnetic"
            onClick={copyEmail}
            data-cursor="COPY"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Copied address" : "Copy email"}
          </button>
        </div>
      </div>

      <div className="contact-footer">
        <div className="location-time">
          <Globe2 size={17} />
          <span>Chennai, Tamil Nadu, India</span>
          <LocalTime />
        </div>

        <div className="footer-links">
          <a
            href={profile.github}
            target="_blank"
            rel="noreferrer"
            data-cursor="GITHUB"
          >
            GitHub <ArrowUpRight size={15} />
          </a>
          <a
            href={profile.linkedin}
            target="_blank"
            rel="noreferrer"
            data-cursor="LINKEDIN"
          >
            LinkedIn <ArrowUpRight size={15} />
          </a>
          <a
            href="#home"
            className="warp-top"
            aria-label="Back to top"
            data-cursor="TOP"
          >
            <ArrowUp size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
