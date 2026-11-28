import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: () => (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Closetmate</h1>
      <p className="mt-2 text-sm opacity-70">Scaffold only. The items grid arrives in phase 3.</p>
    </main>
  ),
})
