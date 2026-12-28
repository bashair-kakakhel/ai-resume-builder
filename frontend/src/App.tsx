import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AppLayout } from "./layouts/AppLayout";
import { PublicLayout } from "./layouts/PublicLayout";
import { AnalysisPage, AssistantPage, HelpPage, ProfilePage, SettingsPage, TemplatesAppPage, VersionsPage } from "./pages/AppPages";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from "./pages/AuthPages";
import { CreateResumePage } from "./pages/CreateResumePage";
import { DashboardPage } from "./pages/DashboardPage";
import { LandingPage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { AboutPage, PrivacyPage, TemplatesGalleryPage, TermsPage } from "./pages/PublicPages";
import { ResumeEditorPage } from "./pages/ResumeEditorPage";
import { ResumesPage } from "./pages/ResumesPage";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { useAuth } from "./store/auth";

const client = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15_000 },
  },
});

function Boot() {
  const hydrate = useAuth((state) => state.hydrate);
  useEffect(() => { hydrate(); }, [hydrate]);
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/templates" element={<TemplatesGalleryPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="resumes" element={<ResumesPage />} />
          <Route path="resumes/new" element={<CreateResumePage />} />
          <Route path="resumes/:id" element={<ResumeEditorPage />} />
          <Route path="templates" element={<TemplatesAppPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="versions" element={<VersionsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Boot />
        <Toaster richColors position="top-right" closeButton />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
