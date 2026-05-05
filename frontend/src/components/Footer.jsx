import { Link } from 'react-router-dom'

const linkClass = 'text-sm text-slate-600 transition hover:text-slate-900'

export default function Footer() {
  return (
    <footer className="mt-auto bg-violet-50/80 px-4 pb-6 pt-14 sm:px-6">
      <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <span className="mb-3 inline-block text-2xl font-bold tracking-tight text-slate-900">Rems</span>
          <p className="max-w-xs text-sm text-slate-600">
            Bangladesh&apos;s trusted marketplace for verified listings and AI-assisted real estate workflows.
          </p>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-900">Platform</h3>
          <ul className="space-y-2.5">
            <li><Link to="/properties" className={linkClass}>Search Map</Link></li>
            <li><Link to="/cost-estimator" className={linkClass}>AI Estimator</Link></li>
            <li><a href="#developer" className={linkClass}>Developer Portal</a></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-900">Company</h3>
          <ul className="space-y-2.5">
            <li><a href="#about" className={linkClass}>About Us</a></li>
            <li><a href="#careers" className={linkClass}>Careers</a></li>
            <li><a href="#privacy" className={linkClass}>Privacy Policy</a></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-900">Support</h3>
          <ul className="space-y-2.5">
            <li><a href="#help" className={linkClass}>Help Center</a></li>
            <li><Link to="/contact" className={linkClass}>Contact Sales</Link></li>
            <li><a href="#api" className={linkClass}>API Docs</a></li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-9 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-slate-300/70 pt-5 text-xs text-slate-500">
        <span>(c) {new Date().getFullYear()} Rems. All rights reserved.</span>
        <div className="flex gap-4">
          <a href="#status" className="transition hover:text-slate-900">System Status</a>
          <a href="#privacy" className="transition hover:text-slate-900">Privacy</a>
        </div>
      </div>
    </footer>
  )
}
