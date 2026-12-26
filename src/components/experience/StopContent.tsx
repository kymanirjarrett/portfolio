import type { ReactNode } from 'react'

export interface ExperienceStop {
  id: string
  name: string
  logo: string
  header: ReactNode
  body: ReactNode
}

export const LOGO_SIZE = 64
export const CARD_PADDING = 28

/** A stop's text. CardSpiral measures and moves the parts marked `data-part`. */
export default function StopContent({ stop }: { stop: ExperienceStop }) {
  return (
    <div data-part="content" style={{ padding: CARD_PADDING }}>
      <header style={{ minHeight: LOGO_SIZE, paddingLeft: LOGO_SIZE + 18 }}>{stop.header}</header>
      <div data-part="window" className="mt-5 overflow-hidden">
        <div data-part="pan">{stop.body}</div>
      </div>
    </div>
  )
}
