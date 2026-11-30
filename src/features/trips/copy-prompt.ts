import { toast } from '@/components/ui/toast'

export async function copyPrompt(prompt: string, title: string, description: string) {
  try {
    await navigator.clipboard.writeText(prompt)
    toast.success(title, { description })
  } catch {
    toast.error('Could not copy the prompt')
  }
}
