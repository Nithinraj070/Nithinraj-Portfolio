"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ArrowRight, Menu, X, Search } from "lucide-react";
import { chapters } from "@/data/profile";
import {
  getStationForProgress,
  scrollToChapter,
  subscribeWorld,
  worldState,
} from "@/lib/world-data";
const links = [
  ...chapters.map(([id, title]) => ({ id, title, url: "/#" + id })),
  { id: "certificates", title: "Certificates", url: "/certificates/" },
];
export function Mark() {
  return (
    <svg
      width="53"
      height="36"
      viewBox="0 0 53 36"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M0 33 8 3h9l14 18 5-18h9l-8 30h-9L14 15 9 33Z" />
      <path fill="var(--accent)" d="M43 25h9v8h-9z" />
    </svg>
  );
}
export function Navigation() {
  const path = usePathname(),
    dialog = useRef<HTMLDialogElement>(null),
    [query, setQuery] = useState(""),
    [current, setCurrent] = useState("home"),
    [solid, setSolid] = useState(false);
  const active =
    path === "/"
      ? current
      : path.startsWith("/projects/")
        ? "projects"
        : path.slice(1);
  const open = () => {
    setQuery("");
    dialog.current?.showModal();
  };
  useEffect(() => {
    const onWorld = () => {
      if (path !== "/") return;
      const st = getStationForProgress(worldState.progress);
      const mapped = st.chapter === "philosophy" ? "about" : st.chapter;
      setCurrent(mapped);
      setSolid(worldState.progress > 0.02);
    };
    const unsub = subscribeWorld(onWorld);
    const onScroll = () => {
      if (path !== "/") {
        setSolid(window.scrollY > 50);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    onScroll();
    return () => {
      unsub();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [path]);
  const matches = links.filter((x) =>
    x.title.toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <header className={"site-nav " + (solid || path !== "/" ? "solid" : "")}>
        <Link href="/#home" className="brand" aria-label="Nithinraj P. home">
          <Mark />
        </Link>
        <nav aria-label="Primary">
          {links
            .filter((x) =>
              ["home", "about", "projects", "certificates"].includes(x.id),
            )
            .map((x) => (
              <Link
                key={x.id}
                href={x.url}
                aria-current={active === x.id ? "location" : undefined}
              >
                {x.title}
              </Link>
            ))}
        </nav>
        <div className="nav-actions">
          <Link className="talk" href="/#contact">
            Let’s talk <ArrowUpRight size={17} />
          </Link>
          <button
            type="button"
            className="menu-trigger"
            aria-label="Open navigation"
            onClick={open}
          >
            <Menu />
          </button>
        </div>
      </header>
      <dialog
        className="palette"
        ref={dialog}
        aria-label="Jump to section"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <div className="command">
            <Search size={20} />
            <input
              autoFocus
              placeholder="Jump to…"
              aria-label="Find a section"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter")
                  dialog.current?.querySelector("a")?.click();
              }}
            />
            <button
              onClick={() => dialog.current?.close()}
              aria-label="Close navigation"
            >
              <X />
            </button>
          </div>
          {matches.map((x) => (
            <Link
              href={x.url}
              key={x.id}
              onClick={(e) => {
                dialog.current?.close();
                if (path === "/" && x.url.startsWith("/#")) {
                  e.preventDefault();
                  scrollToChapter(x.id);
                }
              }}
            >
              {x.title}
              <ArrowRight size={18} />
            </Link>
          ))}
          {!matches.length && <p>No matching sections</p>}
        </div>
      </dialog>
      {path === "/" && (
        <nav className="rail" aria-label="Chapters">
          {chapters.map(([id, title], i) => (
            <a
              key={id}
              href={"#" + id}
              aria-label={title}
              aria-current={id === active ? "location" : undefined}
            >
              <span>{title}</span>
              <i />
              {id === active && <b>0{i + 1}</b>}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
