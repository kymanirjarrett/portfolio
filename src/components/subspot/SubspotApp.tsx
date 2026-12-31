import '@fontsource-variable/inter'
import './subspot.css'
import { clubs, matches } from '@/data/subspot'
import WhatIf from './WhatIf'

const match = matches.find((m) => clubs[m.home].name === 'Brentford')!

/** A working preview of Subspot's next design, for PhonePreview to show. */
export default function SubspotApp() {
  return (
    <div className="subspot h-full overflow-y-auto px-5 pb-8 pt-12 text-[13px] leading-[1.4]">
      <WhatIf match={match} />
    </div>
  )
}
