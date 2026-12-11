import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import Layout from './components/layout/Layout'
import RequireAuth from './components/auth/RequireAuth'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import TableManagement from './pages/TableManagement'
import Reservations from './pages/Reservations'
import WaitingList from './pages/WaitingList'
import CustomerBooking from './pages/CustomerBooking'
import CustomerMyBookings from './pages/CustomerMyBookings'
import CustomerProfile from './pages/CustomerProfile'
import UsersAdmin from './pages/UsersAdmin'
import Analytics from './pages/Analytics'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/book"
            element={
              <RequireAuth roles={['customer']}>
                <CustomerBooking />
              </RequireAuth>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <RequireAuth roles={['customer']}>
                <CustomerMyBookings />
              </RequireAuth>
            }
          />
          <Route
            path="/profile"
            element={
              <RequireAuth roles={['customer']}>
                <CustomerProfile />
              </RequireAuth>
            }
          />

          <Route
            element={
              <RequireAuth roles={['admin', 'staff']}>
                <Layout />
              </RequireAuth>
            }
          >
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tables" element={<TableManagement />} />
            <Route path="floor" element={<Navigate to="/tables" replace />} />
            <Route path="reservations" element={<Reservations />} />
            <Route path="waitlist" element={<WaitingList />} />
            <Route
              path="analytics"
              element={
                <RequireAuth roles={['admin']}>
                  <Analytics />
                </RequireAuth>
              }
            />
            <Route
              path="users"
              element={
                <RequireAuth roles={['admin']}>
                  <UsersAdmin />
                </RequireAuth>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
