"use client";
export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="message">
      <p className="eyebrow">Something went wrong</p>
      <h1>This view couldn’t load.</h1>
      <button className="pill" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
