import AdminAuditPage from './features/admin/AdminAuditPage'
import AdminSystemPage from './features/admin/AdminSystemPage'
import AdminIncidentsPage from './features/admin/AdminIncidentsPage'
import AdminUsersPage from './features/admin/AdminUsersPage'
import AdminDashboard from './features/admin/AdminDashboard'
import ResponderMissionsPage from './features/responder/ResponderMissionsPage'
import ResponderDashboard from './features/responder/ResponderDashboard'
import CoordinatorOperationsPage from './features/coordinator/CoordinatorOperationsPage'
import CoordinatorAssignmentsPage from './features/coordinator/CoordinatorAssignmentsPage'
import CoordinatorIncidentsPage from './features/coordinator/CoordinatorIncidentsPage'
import CoordinatorDashboard from './features/coordinator/CoordinatorDashboard'
import MyIncidentsPage from './features/citizen/MyIncidentsPage'
import ReportIncidentPage from './features/citizen/ReportIncidentPage'
import CitizenDashboard from './features/citizen/CitizenDashboard'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router'

import HomePage from './pages/HomePage'

import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'

import ProtectedRoute from './routes/ProtectedRoute'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<HomePage />} />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/register"
          element={<RegisterPage />}
        />

        <Route
          element={
            <ProtectedRoute allowedRoles={['CITIZEN']} />
          }
        >
          <Route
            path="/citizen"
            element={<CitizenDashboard />}
          />

          <Route
            path="/citizen/report"
            element={<ReportIncidentPage />}
          />

          <Route
            path="/citizen/incidents"
            element={<MyIncidentsPage />}
          />
        </Route>

        <Route
          element={
            <ProtectedRoute allowedRoles={['COORDINATOR']} />
          }
        >
          <Route
            path="/coordinator"
            element={<CoordinatorDashboard />}
          />

          <Route
            path="/coordinator/missions"
            element={
              <CoordinatorOperationsPage
                key="missions"
                mode="MISSIONS"
              />
            }
          />

          <Route
            path="/coordinator/resolved"
            element={
              <CoordinatorOperationsPage
                key="resolved"
                mode="RESOLVED"
              />
            }
          />

          <Route
            path="/coordinator/assignments"
            element={<CoordinatorAssignmentsPage />}
          />

          <Route
            path="/coordinator/incidents"
            element={
              <CoordinatorIncidentsPage key="all-incidents" />
            }
          />

          <Route
            path="/coordinator/reviews"
            element={
              <CoordinatorIncidentsPage
                key="pending-reviews"
                pendingOnly
              />
            }
          />
        </Route>

        <Route
          element={
            <ProtectedRoute allowedRoles={['RESPONDER']} />
          }
        >
          <Route
            path="/responder"
            element={<ResponderDashboard />}
          />

          <Route
            path="/responder/assignments"
            element={
              <ResponderMissionsPage
                key="all-assignments"
                mode="ALL"
              />
            }
          />

          <Route
            path="/responder/missions"
            element={
              <ResponderMissionsPage
                key="active-missions"
                mode="ACTIVE"
              />
            }
          />

          <Route
            path="/responder/completed"
            element={
              <ResponderMissionsPage
                key="completed-missions"
                mode="COMPLETED"
              />
            }
          />
        </Route>

        <Route
          element={
            <ProtectedRoute allowedRoles={['ADMIN']} />
          }
        >
          <Route
            path="/admin"
            element={<AdminDashboard />}
          />

          <Route
            path="/admin/audit"
            element={<AdminAuditPage />}
          />

          <Route
            path="/admin/system"
            element={<AdminSystemPage />}
          />

          <Route
            path="/admin/incidents"
            element={<AdminIncidentsPage />}
          />

          <Route
            path="/admin/users"
            element={<AdminUsersPage />}
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  )
}
