import { useRef, type PointerEvent } from 'react'
import Tooltip from '@/components/Tooltip'

/**
 * The close button. The pointer is a drop of water, and it pours into this button:
 * the drop goes in, the tide comes up, and the cross swims out and back. The button
 * also leans towards the mouse, since the drop is no longer there to show it.
 */
export default function TideButton({ label, onClick }: { label: string; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  function lean(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const box = ref.current!.parentElement!.getBoundingClientRect()
    const x = e.clientX - box.x - box.width / 2
    const y = e.clientY - box.y - box.height / 2
    ref.current!.style.transform = `translate(${x * 0.22}px, ${y * 0.22}px)`
  }
  return (
    <Tooltip label="Close" align="end">
      <span
        data-drinks
        className="-m-2 block p-2"
        onPointerMove={lean}
        onPointerLeave={() => (ref.current!.style.transform = '')}
      >
        <button ref={ref} type="button" aria-label={label} onClick={onClick} className="tide">
          <i aria-hidden="true" />
          <b aria-hidden="true" />
          <b aria-hidden="true" />
        </button>
      </span>
    </Tooltip>
  )
}
