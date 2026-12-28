import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export function DashboardPage() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: async () => (await api.get("/dashboard/statistics")).data });
  const recent = useQuery({ queryKey: ["recent"], queryFn: async () => (await api.get("/dashboard/recent-resumes")).data });

  if (stats.isLoading) return <div className="grid gap-4 md:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="card h-24 animate-pulse" />)}</div>;

  const cards = [
    ["Total Resumes", stats.data?.total_resumes ?? 0],
    ["Completed Resumes", stats.data?.completed_resumes ?? 0],
    ["Draft Resumes", stats.data?.draft_resumes ?? 0],
    ["Average Quality Score", stats.data?.average_quality_score ?? 0],
    ["Total Downloads", stats.data?.total_downloads ?? 0],
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-5">
        {cards.map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Recent resumes</h2>
          <Link className="btn-secondary" to="/app/resumes">View all</Link>
        </div>
        {!recent.data?.length ? (
          <div className="card p-8 text-center">
            <h3 className="font-medium">No resumes yet</h3>
            <p className="mt-2 text-sm text-muted">Create your first resume to see live statistics here.</p>
            <Link className="btn-primary mt-4" to="/app/resumes/new">Create Resume</Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recent.data.map((item: any) => (
              <Link key={item.id} to={`/app/resumes/${item.id}`} className="card p-4">
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted">{item.target_role || "No target role"} · {item.template_name}</p>
                <p className="mt-2 text-sm">Completion {item.completion_percent}% · Score {item.quality_score ?? "—"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
