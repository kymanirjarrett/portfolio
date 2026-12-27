import { motion, useScroll, useTransform } from 'motion/react'

/** Sand that gives way to sea as the page scrolls. Colour alone, so it costs nothing to run. */
export default function SeaBackdrop() {
  const { scrollYProgress } = useScroll()
  const y = useTransform(scrollYProgress, [0, 1], ['0vh', '-84vh'])
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <motion.div className="sea" style={{ y }}>
        <i />
        <i />
        <i />
      </motion.div>
    </div>
  )
}
