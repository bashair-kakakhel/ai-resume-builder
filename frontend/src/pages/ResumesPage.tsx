import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { api, apiError } from "../services/api";

export function ResumesPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("updated");
  const [renameTarget, setRenameTarget] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["resumes", q, status, sort],
    queryFn: async () => (await api.get("/resumes", { params: { q, status, sort } })).data,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/resumes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume deleted");
    },
    onError: (err: any) => toast.error(apiError(err, "Unable to delete this resume.")),
  });

  const items = data?.items || [];

  async function download(id: string, title: string, format: "pdf" | "docx") {
    try {
      const response = await api.post(`/resumes/${id}/export/${format}`, {}, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title || "resume"}.${format}`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} download started`);
    } catch (err: any) {
      toast.error(apiError(err, "Add your full name, email, and target role before exporting."));
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Library" title="My resumes" description="Search, edit, duplicate, and export your drafts." actions={<Link className="btn-primary" to="/app/resumes/new">New resume</Link>} />
      <div className="card mb-5 flex flex-wrap gap-2 p-3">
        <input className="input max-w-xs" aria-label="Search resumes" placeholder="Search resumes" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="completed">Completed</option>
        </select>
        <select className="input w-auto" aria-label="Sort resumes" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="updated">Last updated</option>
          <option value="title">Title</option>
          <option value="score">Quality score</option>
        </select>
      </div>
      {isLoading ? <div className="card h-40 animate-pulse" /> : null}
      {isError ? <div className="card p-6 text-sm text-danger">Unable to load resumes. Refresh and try again.</div> : null}
      {!isLoading && !items.length ? (
        <div className="card p-10 text-center">
          <h2 className="font-medium">{q || status ? "No matching resumes" : "No resumes yet"}</h2>
          <p className="mt-2 text-sm text-muted">{q || status ? "Try a different search or status filter." : "Create a resume to start drafting, analyzing, and exporting."}</p>
          {!q && !status ? <Link className="btn-primary mt-4" to="/app/resumes/new">Create resume</Link> : null}
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item: any) => (
          <article key={item.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-medium">{item.title}</h2>
                <p className="mt-1 text-sm text-muted">{item.target_role} · {item.template_name}</p>
              </div>
              <span className="badge capitalize">{item.status || "draft"}</span>
            </div>
            <div className="progress-track mt-4">
              <div className="progress-fill" style={{ width: `${item.completion_percent || 0}%` }} />
            </div>
            <p className="mt-2 text-sm">Completion {item.completion_percent}% · Score {item.quality_score ?? "—"}</p>
            <p className="text-xs text-muted">Updated {new Date(item.updated_at).toLocaleString()}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link className="btn-primary" to={`/app/resumes/${item.id}`}>Edit</Link>
              <button className="btn-secondary" onClick={() => navigate(`/app/resumes/${item.id}?preview=1`)}>Preview</button>
              <button className="btn-secondary" onClick={() => setRenameTarget(item)}>Rename</button>
              <button className="btn-secondary" onClick={async () => {
                try {
                  await api.post(`/resumes/${item.id}/duplicate`);
                  queryClient.invalidateQueries({ queryKey: ["resumes"] });
                  toast.success("Resume duplicated");
                } catch (err: any) {
                  toast.error(apiError(err, "Unable to duplicate this resume."));
                }
              }}>Duplicate</button>
              <button className="btn-secondary" onClick={() => download(item.id, item.title, "pdf")}>PDF</button>
              <button className="btn-secondary" onClick={() => download(item.id, item.title, "docx")}>DOCX</button>
              <button className="btn-ghost text-danger" onClick={() => setDeleteTarget(item)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
      <ConfirmDialog
        open={!!renameTarget}
        title="Rename resume"
        description="Choose a title that will appear in your library and on exported files."
        confirmLabel="Save title"
        inputLabel="Resume title"
        defaultValue={renameTarget?.title || ""}
        onCancel={() => setRenameTarget(null)}
        onConfirm={async (value) => {
          if (!renameTarget || !value) return;
          try {
            await api.patch(`/resumes/${renameTarget.id}`, { title: value });
            queryClient.invalidateQueries({ queryKey: ["resumes"] });
            toast.success("Resume renamed");
          } catch (err: any) {
            toast.error(apiError(err, "Unable to rename this resume."));
          } finally {
            setRenameTarget(null);
          }
        }}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete resume"
        description={`Delete “${deleteTarget?.title || "this resume"}”? This also removes its saved versions.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
