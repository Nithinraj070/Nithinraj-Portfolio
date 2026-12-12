"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Award,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  CERTIFICATE_CATEGORIES,
  type PublicCertificate,
} from "@/lib/vault/types";
import { vaultRequest, VaultError } from "./api";
import styles from "./vault.module.css";

export function CertificateGallery() {
  const [items, setItems] = useState<PublicCertificate[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All credentials");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    let active = true;
    vaultRequest<{ configured?: boolean; certificates: PublicCertificate[] }>(
      "/api/vault/public",
    )
      .then(({ certificates, configured: isConfigured }) => {
        if (active) {
          setItems(certificates);
          setConfigured(isConfigured !== false);
        }
      })
      .catch((e: unknown) => {
        if (active)
          setError(
            e instanceof VaultError ? e.message : "Unable to load credentials.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ["All credentials", ...CERTIFICATE_CATEGORIES];
  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          [
            item.title,
            item.issuer,
            item.credentialId,
            item.id,
            item.description,
            ...(item.tags ?? []),
          ].some((s) => s?.toLowerCase().includes(q));
        return (
          matchesQuery &&
          (category === "All credentials" || item.category === category)
        );
      }),
    [items, query, category],
  );

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.eyebrow}>
          <span className={styles.dot} /> Selected credentials{" "}
          <span className={styles.eyebrowRule} />
        </div>
        <div className={styles.heroGrid}>
          <div>
            <h1 className={styles.headline}>
              Proof of
              <br />
              <em>practice.</em>
            </h1>
          </div>
          <p className={styles.heroCopy}>
            A collection of course certificates and competition records.
          </p>
        </div>
        <div className={styles.heroMeta}>
          <span>{String(items.length).padStart(2, "0")} credentials</span>
          <span>Certificate collection</span>
        </div>
      </header>

      <section className={styles.gallerySection} aria-label="Certificates">
        <div className={styles.toolbar}>
          <div
            className={styles.filters}
            role="group"
            aria-label="Filter by category"
          >
            {categories.map((tag) => (
              <button
                key={tag}
                className={`${styles.filter} ${category === tag ? styles.filterActive : ""}`}
                onClick={() => setCategory(tag)}
                aria-pressed={category === tag}
              >
                {tag}
              </button>
            ))}
          </div>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true" />
            <span className={styles.srOnly}>Search credentials</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search credentials"
            />
          </label>
        </div>
        {loading ? (
          <div className={styles.state}>
            <span className={styles.spinner} /> Gathering credentials…
          </div>
        ) : error ? (
          <div className={styles.stateError}>
            <ShieldCheck size={22} />
            <div>
              <strong>Credentials are unavailable</strong>
              <p>{error}</p>
            </div>
          </div>
        ) : !configured ? (
          <div className={styles.empty}>
            <Award size={26} />
            <h2>No certificates published yet.</h2>
            <p>Published certificates will appear here.</p>
          </div>
        ) : !filtered.length ? (
          <div className={styles.empty}>
            <Award size={26} />
            <h2>
              {items.length
                ? "Nothing matches this search."
                : "The collection is taking shape."}
            </h2>
            <p>
              {items.length
                ? "Try a different phrase or category."
                : "Published credentials will appear here soon."}
            </p>
          </div>
        ) : (
          <div className={styles.cards}>
            {filtered.map((item, index) => (
              <article className={styles.card} key={item.id}>
                <div className={styles.cardTop}>
                  <span className={styles.cardIndex}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className={styles.cardMark}>
                    <Award size={19} />
                  </span>
                </div>
                {item.fileUrl && item.fileMime?.startsWith("image/") && (
                  <div className={styles.thumb}>
                    <Image
                      src={item.fileUrl}
                      alt={`Certificate image for ${item.title}`}
                      width={720}
                      height={480}
                      unoptimized
                    />
                  </div>
                )}
                <div className={styles.cardBody}>
                  <p className={styles.issuer}>
                    {item.issuer} / {item.category}
                  </p>
                  <h2>{item.title}</h2>
                  {item.credentialId && (
                    <p className={styles.description}>
                      Credential ID · {item.credentialId}
                    </p>
                  )}
                  {item.description && (
                    <p className={styles.description}>{item.description}</p>
                  )}
                </div>
                <div className={styles.tags}>
                  {(item.tags ?? []).map((tag) => (
                    <span key={tag} className={styles.tag}>
                      {tag}
                    </span>
                  ))}
                </div>
                <div className={styles.cardFoot}>
                  <span className={styles.date}>
                    {formatDate(item.issuedAt)}
                  </span>
                  <div className={styles.links}>
                    {item.fileUrl && (
                      <>
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={styles.fileLink}
                        >
                          Preview
                        </a>
                        <a
                          href={item.fileUrl}
                          download={item.fileName ?? `${item.title}.pdf`}
                          className={styles.fileLink}
                        >
                          <ArrowDownToLine size={14} /> Download
                        </a>
                      </>
                    )}
                    {item.credentialUrl && (
                      <a
                        href={item.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open verification link for ${item.title}`}
                      >
                        <ArrowUpRight size={17} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <footer className={styles.galleryFooter}>
        <span>CURATED RECORD / {new Date().getFullYear()}</span>
        <span>
          <ShieldCheck size={14} /> Certificate collection
        </span>
      </footer>
    </main>
  );
}

function formatDate(value: string) {
  if (!value) return "Date not specified";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.valueOf())
    ? value
    : new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
}
