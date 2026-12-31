import { useId } from 'react'
import { clubs } from '@/data/subspot'
import { cn } from '@/lib/utils'
import { PANEL, ROW, SMALL, Title } from './parts'

interface SettingsProps {
  club: number
  onClub: (club: number) => void
  dark: boolean
  onDark: (dark: boolean) => void
  onTabBar: () => void
}

export default function Settings({ club, onClub, dark, onDark, onTabBar }: SettingsProps) {
  const select = useId()
  return (
    <>
      <Title>Settings</Title>
      <div className={cn(ROW, 'mt-3')}>
        <label htmlFor={select}>
          Your club
          <span className={SMALL}>Home opens here</span>
        </label>
        <select
          id={select}
          value={club}
          onChange={(e) => onClub(Number(e.target.value))}
          className="min-h-11 cursor-pointer appearance-none bg-transparent text-right text-[--quiet]"
        >
          {clubs.map(({ name }, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <div className={ROW}>
        Appearance
        <span className="flex rounded-full bg-[--surface] p-[3px] text-[14px]">
          {[false, true].map((on) => (
            <button
              key={String(on)}
              type="button"
              aria-pressed={dark === on}
              onClick={() => onDark(on)}
              className={cn(
                'min-h-10 rounded-full px-3.5',
                dark === on && 'bg-[--screen] shadow-[0_0_0_1px_var(--line)]'
              )}
            >
              {on ? 'Dark' : 'Light'}
            </button>
          ))}
        </span>
      </div>
      <button type="button" className={ROW} onClick={onTabBar}>
        <span>
          Tab bar
          <span className={SMALL}>Choose what stays in reach</span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
      <h3 className="mt-6 text-[16px] font-semibold">Forecast</h3>
      <p className={ROW}>
        <span>
          Simulated seasons
          <span className={SMALL}>For this preview</span>
        </span>
        <span className="text-[13px] font-normal text-[--quiet]">400,000</span>
      </p>
      <p className={ROW}>
        Results as of
        <span className="text-[13px] font-normal text-[--quiet]">Nov 29, 2026</span>
      </p>
      <p className={PANEL}>
        <span className="block text-[15px] font-semibold">Runs on this phone</span>
        <span className="mt-1 block text-[--quiet]">
          No account and no tracking. The model and the simulator both work offline.
        </span>
      </p>
    </>
  )
}
