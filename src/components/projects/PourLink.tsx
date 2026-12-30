/**
 * A link that fills with water, like the close button. The label is there twice:
 * dark on the pill, and light inside the water, so each letter changes colour just
 * where the water has reached it.
 */
export default function PourLink({ href, children }: { href: string; children: string }) {
  return (
    <span data-drinks className="-m-1.5 block p-1.5">
      <a href={href} target="_blank" rel="noopener noreferrer" className="pour">
        {children}
        <i aria-hidden="true">
          <b>
            <u>{children}</u>
          </b>
        </i>
      </a>
    </span>
  )
}
