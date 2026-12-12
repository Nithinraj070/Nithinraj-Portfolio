import Link from "next/link";
export default function Missing() {
  return (
    <main className="message">
      <span className="eyebrow">404 / Out of range</span>
      <h1>Page not found.</h1>
      <Link className="pill" href="/">
        Back home ↗
      </Link>
    </main>
  );
}
