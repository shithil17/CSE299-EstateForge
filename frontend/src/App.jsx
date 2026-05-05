import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import AITools from './pages/AITools'
import Contact from './pages/Contact'
import CostEstimator from './pages/CostEstimator'
import Home from './pages/Home'
import Properties from './pages/Properties'

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/properties" element={<Properties />} />
            <Route path="/ai-tools" element={<AITools />} />
            <Route path="/cost-estimator" element={<CostEstimator />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}
