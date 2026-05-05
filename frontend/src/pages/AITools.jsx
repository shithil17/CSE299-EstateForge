function ShellPage({ title, text }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-3 max-w-xl text-slate-600">{text}</p>
    </div>
  )
}

export default function AITools() {
  return <ShellPage title="AI Tools" text="Generators, verify, and auto-response tools will live here." />
}
