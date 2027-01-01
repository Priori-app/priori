import { CircleHelp } from 'lucide-react'

export function ToolHelp({ label, children }: { label: string; children: string }) {
  return <details className="tool-help" data-preview-control>
    <summary><CircleHelp aria-hidden="true" /> {label}</summary>
    <p>{children}</p>
  </details>
}
