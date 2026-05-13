// Visual styling helpers shared by the Properties list and detail pages.
// Each building type maps to an icon + a tailwind gradient so cards stay
// visually distinct even without listing photos.

import {
  Briefcase,
  Building,
  Building2,
  Factory,
  Home,
  Landmark,
  Layers,
  MapPinned,
  Store,
  Warehouse,
} from 'lucide-react'

const VISUALS = {
  Apartment: {
    icon: Building2,
    gradient: 'from-sky-400 via-cyan-400 to-teal-500',
    glow: 'shadow-sky-200/60',
  },
  Shop: {
    icon: Store,
    gradient: 'from-amber-400 via-orange-400 to-rose-400',
    glow: 'shadow-orange-200/60',
  },
  Floor: {
    icon: Layers,
    gradient: 'from-indigo-400 via-violet-500 to-purple-500',
    glow: 'shadow-violet-200/60',
  },
  Office: {
    icon: Briefcase,
    gradient: 'from-slate-500 via-blue-500 to-indigo-500',
    glow: 'shadow-blue-200/60',
  },
  Building: {
    icon: Building,
    gradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    glow: 'shadow-teal-200/60',
  },
  'Residential Plot': {
    icon: MapPinned,
    gradient: 'from-lime-400 via-green-500 to-emerald-500',
    glow: 'shadow-green-200/60',
  },
  Duplex: {
    icon: Home,
    gradient: 'from-fuchsia-400 via-pink-500 to-rose-500',
    glow: 'shadow-pink-200/60',
  },
  'Commercial Plot': {
    icon: Landmark,
    gradient: 'from-orange-400 via-red-400 to-rose-500',
    glow: 'shadow-rose-200/60',
  },
  Warehouse: {
    icon: Warehouse,
    gradient: 'from-stone-400 via-zinc-500 to-slate-600',
    glow: 'shadow-zinc-200/60',
  },
  Factory: {
    icon: Factory,
    gradient: 'from-slate-500 via-gray-600 to-zinc-700',
    glow: 'shadow-slate-200/60',
  },
  House: {
    icon: Home,
    gradient: 'from-rose-400 via-amber-400 to-yellow-400',
    glow: 'shadow-amber-200/60',
  },
  Others: {
    icon: Building,
    gradient: 'from-slate-400 via-slate-500 to-slate-600',
    glow: 'shadow-slate-200/60',
  },
}

const FALLBACK = VISUALS.Others

export function getPropertyVisual(buildingType) {
  if (!buildingType) return FALLBACK
  return VISUALS[buildingType] || FALLBACK
}
