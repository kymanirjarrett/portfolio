import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { EMAIL } from '@/lib/contact'
import { isCommandMenuShortcut } from '@/lib/platform'
import { CommandMenuProvider, useCommandMenu } from '@/contexts/CommandMenuContext'

function Trigger() {
  const { toggle } = useCommandMenu()
  return (
    <button type="button" onClick={toggle}>
      Open menu
    </button>
  )
}

function renderMenu() {
  return render(
    <MemoryRouter>
      <CommandMenuProvider>
        <Trigger />
      </CommandMenuProvider>
    </MemoryRouter>
  )
}

describe('CommandMenu', () => {
  it.each([
    ['⌘K', '{Meta>}k{/Meta}'],
    ['Ctrl+K', '{Control>}k{/Control}'],
  ])('opens with %s and closes with Escape', async (_name, keys) => {
    const user = userEvent.setup()
    renderMenu()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.keyboard(keys)
    const dialog = await screen.findByRole('dialog', { name: 'Command menu' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Projects/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /LinkedIn/ })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it.each([
    ['k', {}],
    ['Ctrl+Shift+K', { ctrlKey: true, shiftKey: true }],
    ['Ctrl+Alt+K', { ctrlKey: true, altKey: true }],
    ['Ctrl+J', { ctrlKey: true, key: 'j' }],
  ])('leaves %s alone', (_name, keys) => {
    expect(isCommandMenuShortcut(new KeyboardEvent('keydown', { key: 'k', ...keys }))).toBe(false)
  })

  it('copies the email, and says so', async () => {
    const user = userEvent.setup()
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    renderMenu()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(await screen.findByRole('option', { name: /Email/ }))
    expect(write).toHaveBeenCalledWith(EMAIL)
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Email address copied')
    )
  })

  it('returns focus to the trigger when it closes', async () => {
    const user = userEvent.setup()
    renderMenu()
    const trigger = screen.getByRole('button', { name: 'Open menu' })

    await user.click(trigger)
    await screen.findByRole('dialog', { name: 'Command menu' })
    expect(trigger).not.toHaveFocus()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
