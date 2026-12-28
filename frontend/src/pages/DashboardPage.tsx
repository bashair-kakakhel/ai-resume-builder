import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { api } from "../services/api";

export function DashboardPage() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: async () => (await api.get("/dashboard/statistics")).data });
  const recent = useQuery({ queryKey: ["recent"], queryFn: async () => (await api.get("/dashboard/recent-resumes")).data });

  if (stats.isLoading) return <div className="grid gap-4 md:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="card h-24 animate-pulse" />)}</div>;

  const cards = [
    ["Total resumes", stats.data?.total_resumes ?? 0],
    ["Completed", stats.data?.completed_resumes ?? 0],
    ["Drafts", stats.data?.draft_resumes ?? 0],
    ["Average score", stats.data?.average_quality_score ?? 0],
    ["Downloads", stats.data?.total_downloads ?? 0],
  ];

  return (
    <div>
      <PageHeader title="Dashboard" description="Track resume progress, quality, and recent drafts." actions={<Link className="btn-primary" to="/app/resumes/new">Create resume</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Recent resumes</h2>
          <Link className="btn-secondary" to="/app/resumes">View all</Link>
        </div>
        {!recent.data?.length ? (
          <div className="card p-10 text-center">
            <h3 className="font-medium">No resumes yet</h3>
            <p className="mt-2 text-sm text-muted">Create your first resume to see live statistics here.</p>
            <Link className="btn-primary mt-4" to="/app/resumes/new">Create resume</Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recent.data.map((item: any) => (
              <Link key={item.id} to={`/app/resumes/${item.id}`} className="card p-5 transition hover:shadow-lift">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-sm text-muted">{item.target_role || "No target role"} · {item.template_name}</p>
                  </div>
                  <span className="badge">{item.status || "draft"}</span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${item.completion_percent || 0}%` }} />
                </div>
                <p className="mt-2 text-sm text-muted">Completion {item.completion_percent}% · Score {item.quality_score ?? "—"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
