import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import AITools from './pages/AITools'
import Contact from './pages/Contact'
import CostEstimator from './pages/CostEstimator'
import Home from './pages/Home'
import Login from './pages/Login'
import Properties from './pages/Properties'
import PropertyDetail from './pages/PropertyDetail'
import Signup from './pages/Signup'
import FloatingChatbot from './components/FloatingChatbot'
import { AuthProvider, useAuth } from './context/AuthContext'

function RequireGuest({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/properties" element={<Properties />} />
              <Route path="/properties/:id" element={<PropertyDetail />} />
              <Route path="/ai-tools" element={<AITools />} />
              <Route path="/cost-estimator" element={<CostEstimator />} />
              <Route path="/contact" element={<Contact />} />
              <Route
                path="/login"
                element={
                  <RequireGuest>
                    <Login />
                  </RequireGuest>
                }
              />
              <Route
                path="/signup"
                element={
                  <RequireGuest>
                    <Signup />
                  </RequireGuest>
                }
              />
            </Routes>
          </main>
          <Footer />
          <FloatingChatbot />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: '12px',
                fontSize: '14px',
              },
            }}
          />
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}
