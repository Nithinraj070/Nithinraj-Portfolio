"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  CERTIFICATE_CATEGORIES,
  type CertificateCategory,
  type CertificateRecord,
} from "@/lib/vault/types";
import { vaultRequest, VaultError } from "./api";
import styles from "./vault.module.css";

type Session = { authenticated: boolean; email?: string; configured?: boolean };
type Draft = {
  title: string;
  issuer: string;
  category: CertificateCategory;
  credentialId: string;
  issuedAt: string;
  description: string;
  credentialUrl: string;
  tags: string;
  sortOrder: string;
  published: boolean;
};
const blank: Draft = {
  title: "",
  issuer: "",
  category: "Cybersecurity",
  credentialId: "",
  issuedAt: "",
  description: "",
  credentialUrl: "",
  tags: "",
  sortOrder: "0",
  published: false,
};

export function AdminDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [records, setRecords] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All credentials");
  const [editor, setEditor] = useState<CertificateRecord | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(blank);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [cleanupPending, setCleanupPending] = useState(0);
  const [cleaning, setCleaning] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await vaultRequest<{ certificates: CertificateRecord[] }>(
        "/api/vault/certificates",
      );
      setRecords(data.certificates);
      try {
        const cleanup = await vaultRequest<{ pending: number }>(
          "/api/vault/cleanup",
        );
        setCleanupPending(cleanup.pending);
      } catch {
        /* Keep collection usable if cleanup status is unavailable. */
      }
    } catch (e) {
      if (e instanceof VaultError && e.status === 401)
        setSession({ authenticated: false });
      else setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    vaultRequest<Session>("/api/vault/session")
      .then((s) => {
        setConfigured(s.configured !== false);
        setSession(s);
        if (s.authenticated) void refresh();
      })
      .catch((e) => {
        setSession({ authenticated: false });
        setError(errorText(e));
      })
      .finally(() => setChecking(false));
  }, [refresh]);

  const categories = ["All credentials", ...CERTIFICATE_CATEGORIES];
  const visible = useMemo(
    () =>
      records.filter((item) => {
        const q = query.trim().toLowerCase();
        return (
          (!q ||
            [
              item.id,
              item.title,
              item.issuer,
              item.credentialId,
              item.description,
              item.category,
              ...(item.tags ?? []),
            ].some((s) => s?.toLowerCase().includes(q))) &&
          (category === "All credentials" || item.category === category)
        );
      }),
    [records, query, category],
  );

  async function login(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const s = await vaultRequest<Session>("/api/vault/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(s);
      setPassword("");
      await refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    setError("");
    try {
      await vaultRequest("/api/vault/logout", { method: "POST", body: "{}" });
      setSession({ authenticated: false });
      setRecords([]);
      setEditor(null);
      setSelectedFile(null);
      setDraft(blank);
      setNotice("");
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function retryCleanup() {
    setCleaning(true);
    setError("");
    try {
      const result = await vaultRequest<{
        removed: number;
        failed: number;
        pending: number;
      }>("/api/vault/cleanup", { method: "POST", body: "{}" });
      setCleanupPending(result.pending);
      setNotice(
        result.pending
          ? `${result.removed} file${result.removed === 1 ? "" : "s"} removed; ${result.pending} cleanup item${result.pending === 1 ? " remains" : "s remain"}.`
          : "Private file cleanup completed.",
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setCleaning(false);
    }
  }

  function openEditor(item: CertificateRecord | "new") {
    setError("");
    setNotice("");
    setSelectedFile(null);
    setEditor(item);
    setDraft(
      item === "new"
        ? blank
        : {
            title: item.title,
            issuer: item.issuer,
            category: item.category,
            credentialId: item.credentialId ?? "",
            issuedAt: item.issuedAt?.slice(0, 10) ?? "",
            description: item.description ?? "",
            credentialUrl: item.credentialUrl ?? "",
            tags: (item.tags ?? []).join(", "),
            sortOrder: String(item.sortOrder ?? 0),
            published: item.published,
          },
    );
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft.title.trim() || !draft.issuer.trim()) {
      setError("Enter a title and issuing organization.");
      return;
    }
    if (
      draft.published &&
      (editor === "new" ? !selectedFile : !editor?.fileName && !selectedFile)
    ) {
      setError("Choose a certificate file before publishing this credential.");
      return;
    }
    setSaving(true);
    setError("");
    const wantsPublish = draft.published;
    const body = {
      title: draft.title.trim(),
      issuer: draft.issuer.trim(),
      category: draft.category,
      credentialId: draft.credentialId.trim() || null,
      issuedAt: draft.issuedAt,
      description: draft.description.trim() || null,
      credentialUrl: draft.credentialUrl.trim() || null,
      tags: draft.tags
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      sortOrder: Number(draft.sortOrder) || 0,
      published: editor === "new" || selectedFile ? false : draft.published,
    };
    let recordId = editor === "new" ? "" : (editor?.id ?? "");
    let cleanupWarning: string | undefined;
    try {
      if (editor === "new") {
        const result = await vaultRequest<{ certificate: CertificateRecord }>(
          "/api/vault/certificates",
          { method: "POST", body: JSON.stringify(body) },
        );
        recordId = result.certificate.id;
      } else if (editor)
        await vaultRequest(
          `/api/vault/certificates/${encodeURIComponent(editor.id)}`,
          { method: "PATCH", body: JSON.stringify(body) },
        );
      if (selectedFile && recordId)
        cleanupWarning = await uploadFile(recordId, selectedFile);
      if (wantsPublish && !body.published && recordId)
        await vaultRequest(
          `/api/vault/certificates/${encodeURIComponent(recordId)}`,
          { method: "PATCH", body: JSON.stringify({ published: true }) },
        );
      setEditor(null);
      setSelectedFile(null);
      setNotice(cleanupWarning || "Credential saved.");
      await refresh();
    } catch (e) {
      if (recordId && editor === "new") {
        setEditor(null);
        setSelectedFile(null);
        setNotice(
          "Saved as a draft. " + errorText(e) + " Edit the draft to retry.",
        );
        await refresh();
      } else setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: CertificateRecord) {
    if (
      !window.confirm(
        `Remove “${item.title}” from the vault? Its credential will be unpublished and its metadata removed.`,
      )
    )
      return;
    setError("");
    try {
      const result = await vaultRequest<{ cleanupWarning?: string }>(
        `/api/vault/certificates/${encodeURIComponent(item.id)}`,
        { method: "DELETE" },
      );
      setNotice(result.cleanupWarning || "Credential removed from the vault.");
      await refresh();
    } catch (e) {
      setError(errorText(e));
    }
  }

  async function togglePublish(item: CertificateRecord) {
    setError("");
    if (!item.published && !item.fileName) {
      setError("Upload a certificate file before publishing this credential.");
      return;
    }
    try {
      await vaultRequest(
        `/api/vault/certificates/${encodeURIComponent(item.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ published: !item.published }),
        },
      );
      setNotice(
        item.published ? "Credential unpublished." : "Credential published.",
      );
      await refresh();
    } catch (e) {
      setError(errorText(e));
    }
  }

  function validateFile(file: File) {
    if (file.size > 4 * 1024 * 1024) {
      setError("Choose a file under 4 MB.");
      return false;
    }
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      setError("Choose a PDF, JPEG, or PNG file.");
      return false;
    }
    return true;
  }

  function uploadFile(recordId: string, file: File) {
    return new Promise<string | undefined>((resolve, reject) => {
      setUploading(1);
      const xhr = new XMLHttpRequest();
      xhr.open(
        "POST",
        `/api/vault/certificates/${encodeURIComponent(recordId)}/file`,
      );
      xhr.withCredentials = true;
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          setUploading(
            Math.max(1, Math.round((event.loaded / event.total) * 100)),
          );
      };
      xhr.onload = () => {
        setUploading(0);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText).cleanupWarning);
          } catch {
            resolve(undefined);
          }
        } else {
          try {
            reject(
              new Error(JSON.parse(xhr.responseText).error ?? "Upload failed."),
            );
          } catch {
            reject(new Error("Upload failed. Please try again."));
          }
        }
      };
      xhr.onerror = () => {
        setUploading(0);
        reject(
          new Error("Upload interrupted. Check your connection and try again."),
        );
      };
      const data = new FormData();
      data.append("file", file);
      xhr.send(data);
    });
  }

  if (checking)
    return (
      <main className={styles.adminPage}>
        <div className={styles.adminLoading}>
          <LoaderCircle className={styles.spin} size={22} /> Checking secure
          session…
        </div>
      </main>
    );
  if (!session?.authenticated)
    return (
      <main className={`${styles.adminPage} ${styles.loginPage}`}>
        <div className={styles.loginCard}>
          <div className={styles.loginSeal}>
            <LockKeyhole size={22} />
          </div>
          <p className={styles.eyebrow}>Private access / 01</p>
          <h1 className={styles.loginTitle}>The vault.</h1>
          <p className={styles.loginIntro}>
            Sign in to manage your credentials and supporting documents.
          </p>
          {configured === false && (
            <div className={styles.errorBox} role="status">
              <ShieldAlert size={17} />
              <span>
                The vault is not configured. Add the required Supabase
                environment settings to enable owner access.
              </span>
            </div>
          )}
          <form onSubmit={login} className={styles.loginForm}>
            <label>
              Email address
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <div className={styles.passwordField}>
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            <button
              className={styles.primaryButton}
              disabled={saving || configured === false}
            >
              {saving ? (
                <LoaderCircle className={styles.spin} size={16} />
              ) : (
                <LockKeyhole size={16} />
              )}{" "}
              Sign in securely
            </button>
          </form>
          {error && (
            <div className={styles.errorBox} role="alert">
              <ShieldAlert size={17} />
              <span>{error}</span>
            </div>
          )}
          <p className={styles.loginNote}>
            Owner access only. Sessions use secure, HTTP only cookies.
          </p>
        </div>
        <div className={styles.loginAside}>
          <span>NITHINRAJ P. / OWNER ACCESS</span>
          <strong>
            Certificate
            <br />
            <em>vault.</em>
          </strong>
        </div>
      </main>
    );

  return (
    <main className={styles.adminPage}>
      <header className={styles.adminHeader}>
        <Link href="/" className={styles.backLink}>
          <ArrowLeft size={15} /> Portfolio
        </Link>
        <div className={styles.adminIdentity}>
          <span className={styles.statusDot} />
          {session.email ?? "Owner session"}
          <button className={styles.logoutButton} onClick={logout}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>
      <section className={styles.adminIntro}>
        <p className={styles.eyebrow}>Private workspace / credentials</p>
        <div className={styles.adminIntroRow}>
          <div>
            <h1 className={styles.adminTitle}>
              The <em>vault.</em>
            </h1>
            <p>Manage drafts and choose which certificates appear publicly.</p>
          </div>
          <button
            className={styles.primaryButton}
            onClick={() => openEditor("new")}
          >
            <Plus size={17} /> Add credential
          </button>
        </div>
        <div className={styles.stats}>
          <div>
            <span>Total credentials</span>
            <strong>{String(records.length).padStart(2, "0")}</strong>
          </div>
          <div>
            <span>Published</span>
            <strong>
              {String(records.filter((x) => x.published).length).padStart(
                2,
                "0",
              )}
            </strong>
          </div>
          <div>
            <span>Drafts</span>
            <strong>
              {String(records.filter((x) => !x.published).length).padStart(
                2,
                "0",
              )}
            </strong>
          </div>
        </div>
      </section>
      {error && (
        <div className={styles.errorBanner} role="alert">
          <ShieldAlert size={17} />
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className={styles.notice} role="status">
          <Check size={16} />
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}
      {cleanupPending > 0 && (
        <div className={styles.errorBanner} role="status">
          <ShieldAlert size={17} />
          <span>
            {cleanupPending} private file cleanup item
            {cleanupPending === 1 ? "" : "s"} still pending.
          </span>
          <button
            className={styles.secondaryButton}
            onClick={retryCleanup}
            disabled={cleaning}
          >
            {cleaning ? "Retrying…" : "Retry cleanup"}
          </button>
        </div>
      )}
      {editor !== null && (
        <section
          className={styles.editor}
          aria-label={editor === "new" ? "Add credential" : "Edit credential"}
        >
          <div className={styles.editorHead}>
            <div>
              <p className={styles.eyebrow}>
                {editor === "new" ? "New record" : "Edit record"}
              </p>
              <h2>
                {editor === "new" ? "Add a credential" : "Update details"}
              </h2>
            </div>
            <button
              className={styles.iconButton}
              onClick={() => setEditor(null)}
              aria-label="Close editor"
            >
              <X size={19} />
            </button>
          </div>
          <form className={styles.editForm} onSubmit={save}>
            <label>
              Credential title *
              <input
                required
                maxLength={160}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Cloud Practitioner"
              />
            </label>
            <label>
              Issuing organization *
              <input
                required
                maxLength={160}
                value={draft.issuer}
                onChange={(e) => setDraft({ ...draft, issuer: e.target.value })}
                placeholder="e.g. AWS"
              />
            </label>
            <label>
              Category *
              <select
                required
                value={draft.category}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    category: e.target.value as CertificateCategory,
                  })
                }
              >
                {CERTIFICATE_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Issue date *
              <input
                type="date"
                required
                value={draft.issuedAt}
                onChange={(e) =>
                  setDraft({ ...draft, issuedAt: e.target.value })
                }
              />
            </label>
            <label>
              Credential ID
              <input
                maxLength={200}
                value={draft.credentialId}
                onChange={(e) =>
                  setDraft({ ...draft, credentialId: e.target.value })
                }
                placeholder="Optional ID from issuer"
              />
            </label>
            <label>
              Display order
              <input
                type="number"
                value={draft.sortOrder}
                onChange={(e) =>
                  setDraft({ ...draft, sortOrder: e.target.value })
                }
              />
            </label>
            <label className={styles.wide}>
              Description
              <textarea
                rows={3}
                maxLength={4000}
                value={draft.description}
                onChange={(e) =>
                  setDraft({ ...draft, description: e.target.value })
                }
                placeholder="A little context about this credential"
              />
            </label>
            <label className={styles.wide}>
              Verification link
              <input
                type="url"
                value={draft.credentialUrl}
                onChange={(e) =>
                  setDraft({ ...draft, credentialUrl: e.target.value })
                }
                placeholder="https://"
              />
            </label>
            <label className={styles.wide}>
              Tags{" "}
              <span className={styles.fieldHint}>Separate with commas</span>
              <input
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                placeholder="Cloud, Security, Design"
              />
            </label>
            {editor === "new" && (
              <label className={styles.wide}>
                Certificate file {draft.published && "*"}
                <span className={styles.fieldHint}>
                  PDF, JPEG, or PNG · up to 4 MB · selected file uploads when
                  you save
                </span>
                <input
                  type="file"
                  required={draft.published && !selectedFile}
                  accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file && !validateFile(file)) {
                      setSelectedFile(null);
                      e.currentTarget.value = "";
                      return;
                    }
                    setSelectedFile(file);
                    setError("");
                  }}
                />
                {selectedFile && (
                  <span className={styles.fieldHint}>
                    Selected: {selectedFile.name} ·{" "}
                    {formatBytes(selectedFile.size)}
                  </span>
                )}
              </label>
            )}
            <label className={`${styles.publishToggle} ${styles.wide}`}>
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) =>
                  setDraft({ ...draft, published: e.target.checked })
                }
              />
              <span>
                <strong>Publish this credential</strong>
                <small>Upload the credential file before publishing.</small>
              </span>
            </label>
            <div className={`${styles.editorActions} ${styles.wide}`}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setEditor(null)}
              >
                Cancel
              </button>
              <button className={styles.primaryButton} disabled={saving}>
                {saving && <LoaderCircle className={styles.spin} size={16} />}
                {uploading ? "Uploading " + uploading + "%" : "Save credential"}
              </button>
            </div>
          </form>
          {editor !== "new" && (
            <div className={styles.uploadPanel}>
              <div>
                <UploadCloud size={20} />
                <div>
                  <strong>Credential file</strong>
                  <small>
                    {selectedFile
                      ? `Ready to upload: ${selectedFile.name} · ${formatBytes(selectedFile.size)}`
                      : editor.fileName
                        ? `${editor.fileName} · ${formatBytes(editor.fileSize ?? undefined)}`
                        : "PDF, JPEG, or PNG · up to 4 MB"}
                  </small>
                </div>
              </div>
              <label className={styles.secondaryButton}>
                <UploadCloud size={16} />
                {uploading
                  ? `Uploading ${uploading}%`
                  : selectedFile
                    ? "Change file"
                    : editor.fileName
                      ? "Replace file"
                      : "Choose file"}
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file && !validateFile(file)) {
                      setSelectedFile(null);
                      e.currentTarget.value = "";
                      return;
                    }
                    setSelectedFile(file);
                    setError("");
                  }}
                  disabled={uploading > 0}
                />
              </label>
              {selectedFile && (
                <span className={styles.fieldHint}>
                  New file uploads when you save.
                </span>
              )}
              {editor.fileName && (
                <>
                  <a
                    href={`/api/vault/certificates/${encodeURIComponent(editor.id)}/file`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.textLink}
                  >
                    <Eye size={15} /> Preview current file
                  </a>
                  <a
                    href={`/api/vault/certificates/${encodeURIComponent(editor.id)}/file`}
                    download={editor.fileName}
                    className={styles.textLink}
                  >
                    <ArrowDownToLine size={15} /> Download current
                  </a>
                </>
              )}
              {uploading > 0 && (
                <progress
                  aria-label="Upload progress"
                  className={styles.progress}
                  max={100}
                  value={uploading}
                />
              )}
            </div>
          )}
        </section>
      )}
      <section className={styles.recordsSection}>
        <div className={styles.recordsTop}>
          <div>
            <p className={styles.eyebrow}>Collection / {records.length}</p>
            <h2>All credentials</h2>
          </div>
          <label className={styles.search}>
            <Search size={16} />
            <span className={styles.srOnly}>Search credentials</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
            />
          </label>
        </div>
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
        {loading ? (
          <div className={styles.state}>
            <LoaderCircle className={styles.spin} size={19} /> Loading your
            collection…
          </div>
        ) : !visible.length ? (
          <div className={styles.empty}>
            <FileText size={25} />
            <h3>
              {records.length
                ? "No results found."
                : "Your collection starts here."}
            </h3>
            <p>
              {records.length
                ? "Try another search or category."
                : "Add a credential when you are ready to build your collection."}
            </p>
            {!records.length && (
              <button
                className={styles.secondaryButton}
                onClick={() => openEditor("new")}
              >
                <Plus size={16} /> Add first credential
              </button>
            )}
          </div>
        ) : (
          <div className={styles.recordList}>
            {visible.map((item) => (
              <article className={styles.record} key={item.id}>
                <div className={styles.recordIcon}>
                  {item.fileMime?.startsWith("image/") ? (
                    <ImageIcon size={19} />
                  ) : (
                    <FileText size={19} />
                  )}
                </div>
                <div className={styles.recordInfo}>
                  <div className={styles.recordHeading}>
                    <h3>{item.title}</h3>
                    <span
                      className={`${styles.pill} ${item.published ? styles.published : styles.draft}`}
                    >
                      {item.published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p>
                    {item.issuer} <i>·</i> {item.category} <i>·</i>{" "}
                    {formatDate(item.issuedAt)}
                    {item.credentialId && (
                      <>
                        {" "}
                        <i>·</i> ID {item.credentialId}
                      </>
                    )}
                  </p>
                  <div className={styles.tags}>
                    {(item.tags ?? []).map((tag) => (
                      <span key={tag} className={styles.tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className={styles.recordActions}>
                  {item.fileName && (
                    <a
                      className={styles.iconButton}
                      href={`/api/vault/certificates/${encodeURIComponent(item.id)}/file`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Preview certificate file"
                    >
                      <Eye size={17} />
                    </a>
                  )}
                  {item.credentialUrl && (
                    <a
                      className={styles.iconButton}
                      href={item.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open verification link"
                    >
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                  <button
                    className={styles.iconButton}
                    onClick={() => togglePublish(item)}
                    aria-label={
                      item.published
                        ? "Unpublish credential"
                        : "Publish credential"
                    }
                  >
                    {item.published ? (
                      <EyeOff size={17} />
                    ) : (
                      <Check size={17} />
                    )}
                  </button>
                  <button
                    className={styles.iconButton}
                    onClick={() => openEditor(item)}
                    aria-label="Edit credential"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className={`${styles.iconButton} ${styles.deleteButton}`}
                    onClick={() => remove(item)}
                    aria-label="Delete credential"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <footer className={styles.galleryFooter}>
        <span>PRIVATE COLLECTION / SECURE SESSION</span>
        <span>Changes are saved to the vault</span>
      </footer>
    </main>
  );
}

function errorText(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
function formatDate(value?: string) {
  if (!value) return "Date not specified";
  const d = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.valueOf())
    ? value
    : new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(d);
}
function formatBytes(value?: number) {
  if (!value) return "";
  return value < 1024 * 1024
    ? `${Math.ceil(value / 1024)} KB`
    : `${(value / 1024 / 1024).toFixed(1)} MB`;
}
