import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import AiAssistantPage from "./pages/AiAssistantPage";
import LoginPage from "./pages/LoginPage";
import MyTicketsPage from "./pages/MyTicketsPage";
import SubmitTicketPage from "./pages/SubmitTicketPage";
import TicketDetailsPage from "./pages/TicketDetailsPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import RoleDashboard from "./pages/dashboards/RoleDashboard";

function DashboardRedirect() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-slate-950 text-white">Loading SmartQuery...</main>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!profile?.role || profile?.is_active === false) return <Navigate to="/unauthorized" replace />;
  return <Navigate to={`/dashboard/${profile.role}`} replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardRedirect />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/tickets" element={<MyTicketsPage />} />
        <Route path="/tickets/:ticketId" element={<TicketDetailsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/submit-query" element={<SubmitTicketPage />} />
        <Route path="/assistant" element={<AiAssistantPage />} />
        <Route path="/dashboard/student" element={<RoleDashboard role="student" />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["instructor"]} />}>
        <Route path="/dashboard/instructor" element={<RoleDashboard role="instructor" />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["department_staff"]} />}>
        <Route path="/dashboard/department_staff" element={<RoleDashboard role="department_staff" />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["hod"]} />}>
        <Route path="/dashboard/hod" element={<RoleDashboard role="hod" />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/dashboard/admin" element={<RoleDashboard role="admin" />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
