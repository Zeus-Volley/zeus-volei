import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import ProtectedAdminRoute from "./auth/ProtectedAdminRoute";
import AdminPage from "./pages/AdminPage";
import AdminsPage from "./pages/AdminsPage";
import AuditPage from "./pages/AuditPage";
import EventPage from "./pages/EventPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import ParticipantsIndexPage from "./pages/ParticipantsIndexPage";
import ParticipantsPage from "./pages/ParticipantsPage";
import "./index.css";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "eventos/:eventId", element: <EventPage /> },
      { path: "login", element: <LoginPage /> },
      {
        element: <ProtectedAdminRoute />,
        children: [
          { path: "admin", element: <AdminPage /> },
          { path: "admin/participantes", element: <ParticipantsIndexPage /> },
          {
            path: "admin/eventos/:eventId/participantes",
            element: <ParticipantsPage />,
          },
          { path: "admin/administradores", element: <AdminsPage /> },
          { path: "admin/auditoria", element: <AuditPage /> },
        ],
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>,
);
