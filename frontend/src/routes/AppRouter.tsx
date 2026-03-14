import { Fragment, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "../contexts/AuthContext";

const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const HQLayout = lazy(() => import("../components/hq/HQLayout"));
const HQDashboard = lazy(() => import("../pages/hq/HQDashboard"));
const HQOutlets = lazy(() => import("../pages/hq/HQOutlets"));
const HQMenu = lazy(() => import("../pages/hq/HQMenu"));
const HQOutletMenu = lazy(() => import("../pages/hq/HQOutletMenu"));
const HQReports = lazy(() => import("../pages/hq/HQReports"));
const OutletLayout = lazy(() => import("../components/outlet/OutletLayout"));
const OutletDashboard = lazy(() => import("../pages/outlet/OutletDashboard"));
const OutletInventory = lazy(() => import("../pages/outlet/OutletInventory"));
const OutletPOS = lazy(() => import("../pages/outlet/OutletPOS"));
const OutletSales = lazy(() => import("../pages/outlet/OutletSales"));

function FullScreenLoading() {
  return (
    <div className="flex items-center justify-center h-screen">Loading...</div>
  );
}

function ProtectedRoute({
  children,
  role,
}: {
  children: React.ReactNode;
  role: "hq" | "outlet";
}) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullScreenLoading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role)
    return <Navigate to={user.role === "hq" ? "/hq" : "/outlet"} replace />;
  const sessionKey = `${user.role}:${user.outletId ?? user.id}`;
  return <Fragment key={sessionKey}>{children}</Fragment>;
}

function RootRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullScreenLoading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "hq" ? "/hq" : "/outlet"} replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<FullScreenLoading />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<RootRedirect />} />

            <Route
              path="/hq"
              element={
                <ProtectedRoute role="hq">
                  <HQLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<HQDashboard />} />
              <Route path="outlets" element={<HQOutlets />} />
              <Route path="outlets/:outletId/menu" element={<HQOutletMenu />} />
              <Route path="menu" element={<HQMenu />} />
              <Route path="reports" element={<HQReports />} />
            </Route>

            <Route
              path="/outlet"
              element={
                <ProtectedRoute role="outlet">
                  <OutletLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<OutletDashboard />} />
              <Route path="inventory" element={<OutletInventory />} />
              <Route path="pos" element={<OutletPOS />} />
              <Route path="sales" element={<OutletSales />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
