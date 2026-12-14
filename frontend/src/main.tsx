import { FormEvent, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

type AuthMode = "login" | "register";
type JobApplicationStatus = "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED" | "WITHDRAWN";
type ApplicationSort = "date-desc" | "date-asc" | "company-asc";

type ApiError = {
  message?: string;
  fieldErrors?: Record<string, string>;
};

type AuthResponse = { token: string };

type JobApplication = {
  id: string;
  company: string;
  jobTitle: string;
  jobUrl?: string;
  status: JobApplicationStatus;
  appliedDate: string;
  followUpDate?: string;
  notes?: string;
};

type ApplicationForm = Omit<JobApplication, "id">;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "/api").replace(/\/$/, "");
const SESSION_TOKEN_KEY = "hiretrack.jwt";
const STATUS_OPTIONS: JobApplicationStatus[] = ["APPLIED", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN"];

export function getAuthToken() {
  return sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function clearAuthToken() {
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");

  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
}

class ApiRequestError extends Error {
  fieldErrors: Record<string, string>;
  status: number;

  constructor(status: number, error: ApiError) {
    super(error.message ?? "Unable to complete the request.");
    this.status = status;
    this.fieldErrors = error.fieldErrors ?? {};
  }
}

async function requestJson<T>(path: string, options: RequestInit = {}) {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    let error: ApiError = { message: "The server returned an unexpected response." };
    try { error = (await response.json()) as ApiError; } catch { /* use fallback */ }
    throw new ApiRequestError(response.status, error);
  }
  return response.status === 204 ? undefined as T : await response.json() as T;
}

function exportApplicationsCSV(applications: JobApplication[]) {
  const headers = ["Company", "Job Title", "Status", "Applied Date", "Next Follow-up Date", "Job URL", "Notes"];
  const escapeCell = (value: string | undefined) => {
    const cell = value ?? "";
    return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
  };
  const rows = applications.map((application) => [
    application.company,
    application.jobTitle,
    statusLabel(application.status),
    application.appliedDate,
    application.followUpDate,
    application.jobUrl,
    application.notes,
  ].map(escapeCell).join(","));
  const csv = `\ufeff${headers.join(",")}\r\n${rows.join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hiretrack-applications.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyApplication(): ApplicationForm {
  return { company: "", jobTitle: "", jobUrl: "", status: "APPLIED", appliedDate: today(), followUpDate: "", notes: "" };
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getAuthToken()));

  const signOut = () => {
    clearAuthToken();
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AuthCard onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  return <Tracker onUnauthorized={signOut} />;
}

function AuthCard({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!email.trim()) nextErrors.email = "Email is required.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Password is required.";
    else if (mode === "register" && password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
    return nextErrors;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError("");
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      const response = await apiFetch(`/auth/${mode === "login" ? "login" : "register"}`, {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        let error: ApiError = { message: "Unable to complete the request." };
        try { error = (await response.json()) as ApiError; } catch { /* use fallback */ }
        setErrors(error.fieldErrors ?? {});
        setServerError(error.message ?? "Unable to complete the request.");
        return;
      }
      const authResponse = (await response.json()) as AuthResponse;
      sessionStorage.setItem(SESSION_TOKEN_KEY, authResponse.token);
      onAuthenticated();
    } catch {
      setServerError("HireTrack could not reach the server. Check that the backend is running and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="app-shell auth-shell">
      <section className="welcome-panel">
        <div className="brand-mark" aria-hidden="true">HT</div>
        <p className="eyebrow">Job application tracker</p>
        <h1>Keep every opportunity moving.</h1>
        <p className="intro">Sign in to organize your applications, follow up at the right time, and keep your search on track.</p>
      </section>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-tabs" role="tablist" aria-label="Authentication options">
          <button className={mode === "login" ? "tab active" : "tab"} onClick={() => switchMode("login")} type="button">Sign in</button>
          <button className={mode === "register" ? "tab active" : "tab"} onClick={() => switchMode("register")} type="button">Create account</button>
        </div>
        <div className="auth-content">
          <p className="eyebrow">Welcome to HireTrack</p>
          <h2 id="auth-title">{mode === "login" ? "Sign in to your account" : "Start tracking your search"}</h2>
          <p className="helper-text">{mode === "login" ? "Pick up where you left off." : "Use an email and password to create your account."}</p>
          {serverError && <div className="message error" role="alert">{serverError}</div>}
          <form onSubmit={submit} noValidate>
            <label htmlFor="email">Email address</label>
            <input autoComplete="email" id="email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" type="email" value={email} aria-invalid={Boolean(errors.email)} />
            {errors.email && <p className="field-error">{errors.email}</p>}
            <label htmlFor="password">Password</label>
            <input autoComplete={mode === "login" ? "current-password" : "new-password"} id="password" onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" type="password" value={password} aria-invalid={Boolean(errors.password)} />
            {errors.password && <p className="field-error">{errors.password}</p>}
            <button className="submit-button" disabled={isSubmitting} type="submit">{isSubmitting ? "Working..." : mode === "login" ? "Sign in" : "Create account"}</button>
          </form>
        </div>
      </section>
    </main>
  );
}

function Tracker({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobApplicationStatus | "ALL">("ALL");
  const [sortBy, setSortBy] = useState<ApplicationSort>("date-desc");
  const [form, setForm] = useState<ApplicationForm>(emptyApplication());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const summaryCounts = applications.reduce<Record<JobApplicationStatus, number>>((counts, application) => {
    counts[application.status] += 1;
    return counts;
  }, { APPLIED: 0, INTERVIEW: 0, OFFER: 0, REJECTED: 0, WITHDRAWN: 0 });
  const filteredApplications = applications.filter((application) => {
    const matchesSearch = !normalizedSearch
      || application.company.toLowerCase().includes(normalizedSearch)
      || application.jobTitle.toLowerCase().includes(normalizedSearch);
    const matchesStatus = statusFilter === "ALL" || application.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const visibleApplications = [...filteredApplications].sort((left, right) => {
    if (sortBy === "company-asc") return left.company.localeCompare(right.company);
    const dateComparison = left.appliedDate.localeCompare(right.appliedDate);
    return sortBy === "date-desc" ? -dateComparison : dateComparison;
  });

  const loadApplications = async () => {
    setIsLoading(true);
    setError("");
    try {
      setApplications(await requestJson<JobApplication[]>("/applications"));
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) onUnauthorized();
      else setError(requestError instanceof Error ? requestError.message : "Unable to load applications.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { void loadApplications(); }, []);

  const updateForm = (field: keyof ApplicationForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: "" }));
  };

  const openNew = () => {
    setEditingId(null);
    setForm(emptyApplication());
    setFormErrors({});
    setIsFormOpen(true);
  };

  const openEdit = (application: JobApplication) => {
    setEditingId(application.id);
    setForm({ company: application.company, jobTitle: application.jobTitle, jobUrl: application.jobUrl ?? "", status: application.status, appliedDate: application.appliedDate, followUpDate: application.followUpDate ?? "", notes: application.notes ?? "" });
    setFormErrors({});
    setIsFormOpen(true);
  };

  const saveApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.company.trim()) nextErrors.company = "Company is required.";
    if (!form.jobTitle.trim()) nextErrors.jobTitle = "Job title is required.";
    if (!form.appliedDate) nextErrors.appliedDate = "Applied date is required.";
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSaving(true);
    setError("");
    try {
      const saved = await requestJson<JobApplication>(editingId ? `/applications/${editingId}` : "/applications", {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify({ ...form, company: form.company.trim(), jobTitle: form.jobTitle.trim(), jobUrl: (form.jobUrl ?? "").trim(), followUpDate: form.followUpDate || null, notes: (form.notes ?? "").trim() }),
      });
      setApplications((current) => editingId ? current.map((item) => item.id === editingId ? saved : item) : [saved, ...current]);
      setIsFormOpen(false);
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) onUnauthorized();
      else if (requestError instanceof ApiRequestError) setFormErrors(requestError.fieldErrors);
      else setError(requestError instanceof Error ? requestError.message : "Unable to save application.");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteApplication = async (id: string) => {
    if (!window.confirm("Delete this job application?")) return;
    try {
      await requestJson<void>(`/applications/${id}`, { method: "DELETE" });
      setApplications((current) => current.filter((item) => item.id !== id));
    } catch (requestError) {
      if (requestError instanceof ApiRequestError && requestError.status === 401) onUnauthorized();
      else setError(requestError instanceof Error ? requestError.message : "Unable to delete application.");
    }
  };

  return (
    <main className="tracker-shell">
      <header className="tracker-header">
        <div><p className="eyebrow">HireTrack workspace</p><h1>Your applications</h1><p className="tracker-subtitle">Keep your search organized and your next step visible.</p></div>
        <button className="secondary-button" onClick={onUnauthorized} type="button">Sign out</button>
      </header>

      {error && <div className="message error" role="alert">{error}</div>}

      <section className="summary-cards" aria-label="Application summary">
        <SummaryCard label="Total" value={applications.length} />
        {STATUS_OPTIONS.map((status) => <SummaryCard key={status} label={statusLabel(status)} value={summaryCounts[status]} status={status} />)}
      </section>

      <div className="tracker-toolbar">
        <div><strong>{filteredApplications.length}</strong> {filteredApplications.length === 1 ? "application" : "applications"}{filteredApplications.length !== applications.length && ` of ${applications.length}`}</div>
        <div className="application-filters">
          <label className="visually-hidden" htmlFor="application-search">Search applications</label>
          <input id="application-search" onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search company or title" type="search" value={searchQuery} />
          <label className="visually-hidden" htmlFor="status-filter">Filter by status</label>
          <select id="status-filter" onChange={(event) => setStatusFilter(event.target.value as JobApplicationStatus | "ALL")} value={statusFilter}>
            <option value="ALL">All statuses</option>
            {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
          </select>
          <label className="visually-hidden" htmlFor="application-sort">Sort applications</label>
          <select id="application-sort" onChange={(event) => setSortBy(event.target.value as ApplicationSort)} value={sortBy}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="company-asc">Company A–Z</option>
          </select>
        </div>
        <div className="toolbar-actions">
          <button className="secondary-button" disabled={visibleApplications.length === 0} onClick={() => exportApplicationsCSV(visibleApplications)} type="button">Export CSV</button>
          <button className="submit-button add-button" onClick={openNew} type="button">+ Add application</button>
        </div>
      </div>

      {isFormOpen && <ApplicationForm form={form} errors={formErrors} editing={Boolean(editingId)} isSaving={isSaving} onCancel={() => setIsFormOpen(false)} onChange={updateForm} onSubmit={saveApplication} />}

      {isLoading ? <div className="empty-state">Loading your applications...</div> : applications.length === 0 ? (
        <div className="empty-state"><h2>No applications yet</h2><p>Add your first opportunity to start tracking your search.</p><button className="submit-button add-button" onClick={openNew} type="button">Add your first application</button></div>
      ) : filteredApplications.length === 0 ? (
        <div className="empty-state"><h2>No matching applications</h2><p>Try a different company, job title, or status filter.</p></div>
      ) : (
        <section className="application-list" aria-label="Job applications">
          {visibleApplications.map((application) => <ApplicationCard application={application} key={application.id} onDelete={deleteApplication} onEdit={openEdit} />)}
        </section>
      )}
    </main>
  );
}

function SummaryCard({ label, value, status }: { label: string; value: number; status?: JobApplicationStatus }) {
  return <div className={`summary-card${status ? ` summary-${status.toLowerCase()}` : ""}`}><span>{label}</span><strong>{value}</strong></div>;
}

function ApplicationForm({ form, errors, editing, isSaving, onCancel, onChange, onSubmit }: { form: ApplicationForm; errors: Record<string, string>; editing: boolean; isSaving: boolean; onCancel: () => void; onChange: (field: keyof ApplicationForm, value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <section className="application-form-panel">
      <div className="form-heading"><div><p className="eyebrow">{editing ? "Update opportunity" : "New opportunity"}</p><h2>{editing ? "Edit application" : "Add application"}</h2></div><button className="icon-button" onClick={onCancel} type="button" aria-label="Close form">×</button></div>
      <form className="application-form" onSubmit={onSubmit} noValidate>
        <div className="form-grid">
          <Field label="Company" name="company" value={form.company} error={errors.company} onChange={onChange} />
          <Field label="Job title" name="jobTitle" value={form.jobTitle} error={errors.jobTitle} onChange={onChange} />
          <Field label="Job URL" name="jobUrl" value={form.jobUrl ?? ""} error={errors.jobUrl} onChange={onChange} type="url" />
          <div><label htmlFor="status">Status</label><select id="status" value={form.status} onChange={(event) => onChange("status", event.target.value)}>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></div>
          <Field label="Applied date" name="appliedDate" value={form.appliedDate} error={errors.appliedDate} onChange={onChange} type="date" />
          <Field label="Next follow-up (optional)" name="followUpDate" value={form.followUpDate ?? ""} error={errors.followUpDate} onChange={onChange} type="date" />
          <div className="full-field"><label htmlFor="notes">Notes</label><textarea id="notes" value={form.notes ?? ""} onChange={(event) => onChange("notes", event.target.value)} placeholder="Add interview details, contacts, or next steps" rows={4} /></div>
        </div>
        <div className="form-actions"><button className="secondary-button" onClick={onCancel} type="button">Cancel</button><button className="submit-button add-button" disabled={isSaving} type="submit">{isSaving ? "Saving..." : editing ? "Save changes" : "Add application"}</button></div>
      </form>
    </section>
  );
}

function Field({ label, name, value, error, onChange, type = "text" }: { label: string; name: keyof ApplicationForm; value: string; error?: string; onChange: (field: keyof ApplicationForm, value: string) => void; type?: string }) {
  return <div><label htmlFor={name}>{label}</label><input id={name} type={type} value={value} onChange={(event) => onChange(name, event.target.value)} aria-invalid={Boolean(error)} />{error && <p className="field-error">{error}</p>}</div>;
}

function ApplicationCard({ application, onEdit, onDelete }: { application: JobApplication; onEdit: (application: JobApplication) => void; onDelete: (id: string) => void }) {
  const overdue = Boolean(application.followUpDate && application.followUpDate < today());
  return <article className="application-card"><div className="application-card-heading"><div><p className="company-name">{application.company}</p><h2>{application.jobTitle}</h2></div><span className={`status status-${application.status.toLowerCase()}`}>{statusLabel(application.status)}</span></div><div className="application-meta"><span>Applied {formatDate(application.appliedDate)}</span>{application.followUpDate && <span className={overdue ? "follow-up overdue" : "follow-up"}>{overdue ? "Overdue follow-up: " : "Follow up: "}{formatDate(application.followUpDate)}</span>}{application.jobUrl && <a href={application.jobUrl} target="_blank" rel="noreferrer">View posting ↗</a>}</div>{application.notes && <p className="application-notes">{application.notes}</p>}<div className="card-actions"><button className="text-button" onClick={() => onEdit(application)} type="button">Edit</button><button className="text-button danger" onClick={() => onDelete(application.id)} type="button">Delete</button></div></article>;
}

function statusLabel(status: JobApplicationStatus) { return status.charAt(0) + status.slice(1).toLowerCase(); }
function formatDate(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(`${value}T00:00:00`)); }

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
