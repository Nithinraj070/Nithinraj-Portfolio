"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDownToLine, ArrowUpRight, Award, Search, ShieldCheck } from "lucide-react";
import { certificates } from "@/data/certificates";
import { certificateCategories } from "@/data/certificate-types";
import styles from "./certificate-gallery.module.css";

export function CertificateGallery() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All credentials");
  const categories = ["All credentials", ...certificateCategories];
  const filtered = useMemo(() => certificates.filter((item) => {
    const q = query.trim().toLowerCase();
    return (!q || [item.title,item.issuer,item.credentialId,item.description,...(item.tags ?? [])].some((value) => value?.toLowerCase().includes(q))) && (category === "All credentials" || item.category === category);
  }), [query,category]);
  return <main className={styles.page}>
    <header className={styles.hero}><div className={styles.eyebrow}><span className={styles.dot}/> Selected credentials <span className={styles.rule}/></div>
      <div className={styles.heroGrid}><h1>Proof of<br/><em>practice.</em></h1><p>A growing collection of courses, competitions and work along the way.</p></div>
      <div className={styles.heroMeta}><span>{String(certificates.length).padStart(2,"0")} credentials</span><span>Updated as the journey grows</span></div>
    </header>
    <section className={styles.gallery} aria-label="Certificates">
      <div className={styles.toolbar}><div className={styles.filters} role="group" aria-label="Filter by category">{categories.map((value)=><button key={value} onClick={()=>setCategory(value)} aria-pressed={category===value} className={category===value?styles.active:""}>{value}</button>)}</div>
      <label className={styles.search}><Search size={16} aria-hidden="true"/><span className={styles.srOnly}>Search certificates</span><input placeholder="Search certificates" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
      {!filtered.length?<div className={styles.empty}><Award size={28}/><h2>{certificates.length?"Nothing matches this search.":"The collection is taking shape."}</h2><p>{certificates.length?"Try another search or category.":"New certificates will appear here as the journey grows."}</p></div>:<div className={styles.cards}>{filtered.map((item,index)=><article className={styles.card} key={item.id}>
        <div className={styles.cardTop}><span>{String(index+1).padStart(2,"0")}</span><Award size={18}/></div>
        {item.file.match(/\.(png|jpe?g|webp|avif)$/i)&&<a className={styles.preview} href={item.file} target="_blank" rel="noreferrer"><Image src={item.file} alt={"Preview of "+item.title} width={900} height={600} unoptimized/></a>}
        <div className={styles.body}><p className={styles.issuer}>{item.issuer} / {item.category}</p><h2>{item.title}</h2>{item.credentialId&&<p className={styles.detail}>Credential ID · {item.credentialId}</p>}{item.description&&<p className={styles.detail}>{item.description}</p>}</div>
        <div className={styles.tags}>{(item.tags??[]).map(tag=><span key={tag}>{tag}</span>)}</div>
        <div className={styles.foot}><time dateTime={item.issuedAt}>{new Intl.DateTimeFormat("en",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(item.issuedAt+"T00:00:00Z"))}</time><div><a href={item.file} target="_blank" rel="noreferrer">Preview</a><a href={item.file} download aria-label={"Download "+item.title}><ArrowDownToLine size={16}/></a>{item.verificationUrl&&<a href={item.verificationUrl} target="_blank" rel="noreferrer" aria-label={"Verify "+item.title}><ArrowUpRight size={16}/></a>}</div></div>
      </article>)}</div>}
    </section><footer className={styles.footer}><span>CURATED RECORD / {new Date().getFullYear()}</span><span><ShieldCheck size={14}/> Certificate collection</span></footer>
  </main>;
}
