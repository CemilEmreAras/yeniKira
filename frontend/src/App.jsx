import { Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CurrencyProvider } from './context/CurrencyContext'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import ScrollToTop from './components/ScrollToTop'
import Header from './components/Header'
import Footer from './components/Footer'
import CookieConsent from './components/CookieConsent'
import { isBookingRoute, showBottomNav } from './components/appShell'
// import WhatsAppButton from './components/WhatsAppButton'
import './App.css'

// Lazy loading pages
const Home = lazy(() => import('./pages/Home'))
const CarList = lazy(() => import('./pages/CarList'))
const Reservation = lazy(() => import('./pages/Reservation'))
const ReservationConfirmation = lazy(() => import('./pages/ReservationConfirmation'))
const Locations = lazy(() => import('./pages/Locations'))
const Franchise = lazy(() => import('./pages/Franchise'))
const FAQ = lazy(() => import('./pages/FAQ'))
const Contact = lazy(() => import('./pages/Contact'))
const About = lazy(() => import('./pages/About'))
const Terms = lazy(() => import('./pages/Terms'))
const Privacy = lazy(() => import('./pages/Privacy'))
const PreSaleAgreement = lazy(() => import('./pages/PreSaleAgreement'))
const DeliveryReturnPolicy = lazy(() => import('./pages/DeliveryReturnPolicy'))
const PaymentResult = lazy(() => import('./pages/PaymentResult'))
const AdminApp = lazy(() => import('./admin/AdminApp'))
const NotFound = lazy(() => import('./pages/NotFound'))

function AnimatedAppContent() {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const booking = isBookingRoute(location.pathname)
  const tabBar = showBottomNav(location.pathname)

  // The admin panel is a standalone app: no site header, footer or cookie banner.
  if (location.pathname === '/admin' || location.pathname.startsWith('/admin/')) {
    return (
      <Suspense fallback={<div className="grid min-h-[100svh] place-items-center bg-ink"><span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" /></div>}>
        <Routes location={location}>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    )
  }

  return (
    <div className={`App ${tabBar ? 'pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0' : ''}`}>
      <Header />
      <main className={`relative w-full ${isHome ? '' : booking ? 'lg:pt-[73px]' : 'pt-[73px]'}`}>
        <Suspense
          fallback={
            <div className="flex items-center justify-center min-h-[60vh]">
              <div className="relative">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-white/10 border-t-brand"></div>
                <div className="absolute inset-0 rounded-full blur-md bg-brand/20 animate-pulse pointer-events-none"></div>
              </div>
            </div>
          }
        >
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.12,
              ease: 'easeOut',
            }}
            className="w-full"
          >
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/cars" element={<CarList />} />
                <Route path="/reservation/:carId" element={<Reservation />} />
                <Route path="/reservation-confirmation/:reservationNumber" element={<ReservationConfirmation />} />
                <Route path="/locations" element={<Locations />} />
                <Route path="/franchise" element={<Franchise />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/pre-sale-agreement" element={<PreSaleAgreement />} />
                <Route path="/delivery-return-policy" element={<DeliveryReturnPolicy />} />
                <Route path="/payment-success" element={<PaymentResult />} />
                <Route path="/payment-fail" element={<PaymentResult />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </motion.div>
        </Suspense>
      </main>
      <Footer />
      <CookieConsent />
      {/* <WhatsAppButton /> */}
    </div>
  )
}

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeProvider>
        <LanguageProvider>
          <CurrencyProvider>
            <ScrollToTop />
            <AnimatedAppContent />
          </CurrencyProvider>
        </LanguageProvider>
      </ThemeProvider>
    </Router>
  )
}

export default App
