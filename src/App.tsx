import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useParams,
} from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Customers from "./pages/Customers";
import CustomerDetail from "./pages/CustomerDetail";
import CustomerForm from "./pages/CustomerForm";
import Buildings from "./pages/Buildings";
import BuildingDetail from "./pages/BuildingDetail";
import BuildingForm from "./pages/BuildingForm";
import FloorDetail from "./pages/FloorDetail";
import Assets from "./pages/Assets";
import AssetDetail from "./pages/AssetDetail";
import AssetQrDetail from "./pages/AssetQrDetail";
import SurveysPage from "./pages/Surveys";
import SurveyExecution from "./pages/SurveyExecution";
import BuildingSurvey from "./pages/BuildingSurvey";
import BuildingSurveySession from "./pages/BuildingSurveySession";
import BuildingSurveyReport from "./pages/BuildingSurveyReport";
import BuildingDigitalTwin from "./pages/BuildingDigitalTwin";
import Quotations from "./pages/Quotations";
import QuotationDetail from "./pages/QuotationDetail";
import GenerateQuotation from "./pages/GenerateQuotation";
import AuditTrail from "./pages/AuditTrail";
import Users from "./pages/Users";
import WorkOrders from "./pages/WorkOrders";
import WorkOrdersList from "./pages/WorkOrdersList";
import WorkOrderDetail from "./pages/WorkOrderDetail";
import Teams from "./pages/Teams";
import Reports from "./pages/Reports";
import ComplianceDashboard from "./pages/ComplianceDashboard";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import PartsLibrary from "./pages/PartsLibrary";
import PartDetail from "./pages/PartDetail";
import Timesheets from "./pages/Timesheets";
import SORs from "./pages/SORs";
import FRAs from "./pages/FRAs";
import FRADetail from "./pages/FRADetail";
import FRAForm from "./pages/FRAForm";

import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import PlanWorkOrder from "./pages/PlanWorkOrder";
import AssignTeam from "./pages/AssignTeam";
import JobsList from "./pages/JobsList";
import JobDetails from "./pages/JobDetails";
import JobAssets from "./pages/JobAssets";
import JobTasks from "./pages/JobTasks";
import JobDocuments from "./pages/JobDocuments";
import SORDetail from "./pages/SORDetail";
import SORForm from "./pages/SORForm";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const LegacyAssetQrRedirect = () => {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/asset-qr/${id}`} replace />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/asset-qr/:id" element={<AssetQrDetail />} />
            <Route
              path="/assets/:id/detail"
              element={<LegacyAssetQrRedirect />}
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers"
              element={
                <ProtectedRoute>
                  <Customers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers/new"
              element={
                <ProtectedRoute>
                  <CustomerForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers/:id/edit"
              element={
                <ProtectedRoute>
                  <CustomerForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customers/:id"
              element={
                <ProtectedRoute>
                  <CustomerDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buildings"
              element={
                <ProtectedRoute>
                  <Buildings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buildings/new"
              element={
                <ProtectedRoute>
                  <BuildingForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buildings/:id"
              element={
                <ProtectedRoute>
                  <BuildingDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buildings/:id/edit"
              element={
                <ProtectedRoute>
                  <BuildingForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buildings/:id/twin"
              element={
                <ProtectedRoute>
                  <BuildingDigitalTwin />
                </ProtectedRoute>
              }
            />
            <Route
              path="/floors/:id"
              element={
                <ProtectedRoute>
                  <FloorDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assets"
              element={
                <ProtectedRoute>
                  <Assets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assets/:id"
              element={
                <ProtectedRoute>
                  <AssetDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sor/:id"
              element={
                <ProtectedRoute>
                  <SORDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sor/:id/edit"
              element={
                <ProtectedRoute>
                  <SORForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/surveys"
              element={
                <ProtectedRoute>
                  <SurveysPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/surveys/:id"
              element={
                <ProtectedRoute>
                  <SurveyExecution />
                </ProtectedRoute>
              }
            />
            <Route
              path="/building-survey"
              element={
                <ProtectedRoute>
                  <BuildingSurvey />
                </ProtectedRoute>
              }
            />
            <Route
              path="/building-survey/:id"
              element={
                <ProtectedRoute>
                  <BuildingSurveySession />
                </ProtectedRoute>
              }
            />
            <Route
              path="/building-survey/:id/report"
              element={
                <ProtectedRoute>
                  <BuildingSurveyReport />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quotations"
              element={
                <ProtectedRoute>
                  <Quotations />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quotations/:id"
              element={
                <ProtectedRoute>
                  <QuotationDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quotations/generate/:buildingSurveyId"
              element={
                <ProtectedRoute>
                  <GenerateQuotation />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders"
              element={
                <ProtectedRoute>
                  <WorkOrdersList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/jobs"
              element={
                <ProtectedRoute>
                  <JobsList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/jobs/:id/details"
              element={
                <ProtectedRoute>
                  <JobDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/jobs/:id/assets"
              element={
                <ProtectedRoute>
                  <JobAssets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/jobs/:id/tasks"
              element={
                <ProtectedRoute>
                  <JobTasks />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/jobs/:id/documents"
              element={
                <ProtectedRoute>
                  <JobDocuments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/plan-work-orders"
              element={
                <ProtectedRoute>
                  <PlanWorkOrder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/:id/assign-team"
              element={
                <ProtectedRoute>
                  <AssignTeam />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/:id/details"
              element={
                <ProtectedRoute>
                  <JobDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/:id"
              element={
                <ProtectedRoute>
                  <WorkOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/work-orders/:id/detail"
              element={
                <ProtectedRoute>
                  <WorkOrderDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teams"
              element={
                <ProtectedRoute>
                  <Teams />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/compliance"
              element={
                <ProtectedRoute>
                  <ComplianceDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <AnalyticsDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit-trail"
              element={
                <ProtectedRoute>
                  <AuditTrail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/parts"
              element={
                <ProtectedRoute>
                  <PartsLibrary />
                </ProtectedRoute>
              }
            />
            <Route
              path="/parts/:id"
              element={
                <ProtectedRoute>
                  <PartDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sors"
              element={
                <ProtectedRoute>
                  <SORs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fra"
              element={
                <ProtectedRoute>
                  <FRAs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fra/new"
              element={
                <ProtectedRoute>
                  <FRAForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fra/:id"
              element={
                <ProtectedRoute>
                  <FRADetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/fra/:id/edit"
              element={
                <ProtectedRoute>
                  <FRAForm />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/timesheets"
              element={
                <ProtectedRoute
                  allowedRoles={[
                    "admin",
                    "management",
                    "operations",
                    "site_team",
                  ]}
                >
                  <Timesheets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <Users />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
