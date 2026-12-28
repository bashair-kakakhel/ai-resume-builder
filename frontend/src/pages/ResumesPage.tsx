import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../services/api";

export function ResumesPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("updated");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["resumes", q, status, sort],
    queryFn: async () => (await api.get("/resumes", { params: { q, status, sort } })).data,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/resumes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Resume deleted");
    },
  });

  const items = data?.items || [];

  async function download(id: string, format: "pdf" | "docx") {
    const response = await api.post(`/resumes/${id}/export/${format}`, {}, { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `resume.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Search resumes" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="completed">Completed</option>
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="updated">Last updated</option>
          <option value="title">Title</option>
          <option value="score">Quality score</option>
        </select>
      </div>
      {isLoading ? <div className="card h-40 animate-pulse" /> : null}
      {!isLoading && !items.length ? <div className="card p-8">No matching resumes.</div> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item: any) => (
          <article key={item.id} className="card p-4">
            <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
            <h2 className="mt-3 font-medium">{item.title}</h2>
            <p className="text-sm text-muted">{item.target_role} · {item.template_name}</p>
            <p className="mt-1 text-sm">Completion {item.completion_percent}% · Score {item.quality_score ?? "—"}</p>
            <p className="text-xs text-muted">Updated {new Date(item.updated_at).toLocaleString()}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link className="btn-secondary" to={`/app/resumes/${item.id}`}>Edit</Link>
              <button className="btn-secondary" onClick={() => navigate(`/app/resumes/${item.id}?preview=1`)}>Preview</button>
              <button className="btn-secondary" onClick={async () => {
                const title = prompt("Rename resume", item.title);
                if (title) {
                  await api.patch(`/resumes/${item.id}`, { title });
                  queryClient.invalidateQueries({ queryKey: ["resumes"] });
                }
              }}>Rename</button>
              <button className="btn-secondary" onClick={async () => {
                await api.post(`/resumes/${item.id}/duplicate`);
                queryClient.invalidateQueries({ queryKey: ["resumes"] });
              }}>Duplicate</button>
              <button className="btn-secondary" onClick={() => download(item.id, "pdf")}>Download</button>
              <button className="btn-secondary" onClick={() => {
                if (confirm("Delete this resume?")) remove.mutate(item.id);
              }}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
