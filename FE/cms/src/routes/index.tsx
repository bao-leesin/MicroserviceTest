import { lazy } from "react";
import { createBrowserRouter, Outlet, Navigate } from "react-router-dom";
import AppLayout from "@/layouts";

const UserPage = lazy(() => import("@/pages/user"));
const ProductPage = lazy(() => import("@/pages/product"));
const OrderPage = lazy(() => import("@/pages/order"));
const PartnerPage = lazy(() => import("@/pages/partner"));
const GroupPage = lazy(() => import("@/pages/group"));
const CategoryPage = lazy(() => import("@/pages/category"));
const FunctionPage = lazy(() => import("@/pages/function"));
const LoginPage = lazy(() => import("@/pages/login"));

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <AppLayout>
        <Outlet />
      </AppLayout>
    ),
    errorElement: <div>Something went wrong!</div>,
    children: [
      { path: "", element: <Navigate to="/login" replace /> },
      { path: "user", element: <UserPage /> },
      { path: "product", element: <ProductPage /> },
      { path: "order", element: <OrderPage /> },
      { path: "partner", element: <PartnerPage /> },
      { path: "group", element: <GroupPage /> },
      { path: "category", element: <CategoryPage /> },
      { path: "function", element: <FunctionPage /> },
      // Catch-all route for 404s
    ],
  },
]);
