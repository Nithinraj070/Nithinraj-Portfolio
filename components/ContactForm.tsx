"use client";
import { useState } from "react";
export function ContactForm() {
  const [status, setStatus] = useState("");
  return (
    <form
      className="contact-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          data = new FormData(form);
        if (!String(data.get("message")).trim()) {
          setStatus("Please enter a message.");
          return;
        }
        setStatus("Sending…");
        try {
          const res = await fetch(
            "https://formspree.io/f/" + process.env.NEXT_PUBLIC_FORMSPREE_ID,
            {
              method: "POST",
              body: data,
              headers: { Accept: "application/json" },
            },
          );
          if (!res.ok) throw Error();
          form.reset();
          setStatus("Message sent. Thank you!");
        } catch {
          setStatus("Couldn’t send. Please use the email link above.");
        }
      }}
    >
      <label>
        Your email
        <input type="email" name="email" required maxLength={254} />
      </label>
      <label>
        Message
        <textarea name="message" minLength={5} maxLength={2500} required />
      </label>
      <button className="pill" disabled={status === "Sending…"}>
        Send message ↗
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
