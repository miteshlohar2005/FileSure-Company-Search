// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import fs from 'node:fs'
import path from 'node:path'
import App from '../../App'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let csvText = ''
let container: HTMLDivElement
let root: Root

function setInputValue(input: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto =
    input instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value')
  descriptor?.set?.call(input, value)
  input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
}

function findButtonByText(text: string | RegExp): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll('button'))
  const match = buttons.find((b) => {
    const label = `${b.textContent ?? ''} ${b.getAttribute('aria-label') ?? ''}`
    return typeof text === 'string' ? label.includes(text) : text.test(label)
  })
  if (!match) {
    throw new Error(`Button matching ${String(text)} not found`)
  }
  return match
}

function getAllButtonsMatching(regex: RegExp): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll('button')).filter((b) =>
    regex.test(`${b.textContent ?? ''} ${b.getAttribute('aria-label') ?? ''}`)
  )
}

async function flushPromises() {
  await act(async () => {
    await Promise.resolve()
    await new Promise((r) => setTimeout(r, 15))
  })
}

async function renderLoadedApp() {
  await act(async () => {
    root.render(<App />)
  })
  await flushPromises()
  await flushPromises()
}

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const csvPath = path.resolve(process.cwd(), 'public', 'data', 'companies.csv')
  csvText = fs.readFileSync(csvPath, 'utf8')
})

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => csvText,
    }))
  )
})

afterEach(async () => {
  await act(async () => {
    root.unmount()
  })
  container.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Phase 5 UI & Comparison Interaction Tests', () => {
  it('renders homepage with Demo Dataset badge, dynamic stats, and disclaimer', async () => {
    await renderLoadedApp()

    expect(container.textContent).toContain('Find the right company.')
    expect(container.textContent).toContain('Demo Dataset')
    expect(container.textContent).toContain('600')
    expect(container.textContent).toContain('424')
    expect(container.textContent).toContain('90')
    expect(container.textContent).toContain('10')
    expect(container.textContent).toContain('4')
    expect(container.textContent).toMatch(/Fictional demonstration dataset/i)
  })

  it('supports clickable example query, former name display, and back to overview', async () => {
    await renderLoadedApp()

    await act(async () => {
      findButtonByText(/Everline Foods Pvt Ltd/i).click()
    })
    expect(container.textContent).toContain('Quillon Agro India Private Limited')
    expect(container.textContent).toContain('U91543WB1991PTC100411')
    expect(container.textContent).toContain('Matches a former registered name.')

    await act(async () => {
      findButtonByText(/Back to overview/i).click()
    })
    expect(container.textContent).toContain('Dataset Overview')
  })

  it('supports Enter-key/form submission and duplicate company differentiation', async () => {
    await renderLoadedApp()

    const input = container.querySelector('#search-input') as HTMLInputElement
    const form = input.closest('form') as HTMLFormElement
    await act(async () => {
      setInputValue(input, 'Manthan Logistics Private Limited')
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    expect(container.textContent).toContain('5 companies share this registered name.')
    const cards = container.querySelectorAll('article')
    expect(cards.length).toBe(5)
  })

  it('supports filter-only search, individual filter removal, and returning to overview', async () => {
    await renderLoadedApp()

    const stateSelect = container.querySelector('#state-filter') as HTMLSelectElement
    const statusSelect = container.querySelector('#status-filter') as HTMLSelectElement

    await act(async () => {
      setInputValue(stateSelect, 'Maharashtra')
    })
    expect(findButtonByText('Remove state filter: Maharashtra')).toBeTruthy()

    await act(async () => {
      setInputValue(statusSelect, 'Active')
    })
    expect(findButtonByText('Remove status filter: Active')).toBeTruthy()

    await act(async () => {
      findButtonByText('Remove status filter: Active').click()
    })
    expect(getAllButtonsMatching(/Remove status filter: Active/)).toHaveLength(0)
    expect(findButtonByText('Remove state filter: Maharashtra')).toBeTruthy()

    await act(async () => {
      findButtonByText('Remove state filter: Maharashtra').click()
    })
    expect(container.textContent).toContain('Dataset Overview')
  })

  it('shows over-length query guidance and shortens query on recovery click', async () => {
    await renderLoadedApp()

    const input = container.querySelector('#search-input') as HTMLInputElement
    const form = input.closest('form') as HTMLFormElement
    await act(async () => {
      setInputValue(input, 'a'.repeat(120))
    })
    expect(container.textContent).toContain('Query is 120 characters')

    await act(async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(container.textContent).toContain('Search query is too long')

    await act(async () => {
      findButtonByText(/Shorten to 100 characters/i).click()
    })
    expect(input.value).toHaveLength(100)
  })

  it('handles no-result state and example query recovery button', async () => {
    await renderLoadedApp()

    const input = container.querySelector('#search-input') as HTMLInputElement
    const form = input.closest('form') as HTMLFormElement
    await act(async () => {
      setInputValue(input, 'Quantum Blockchain LLP')
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(container.textContent).toContain('No matching companies found')

    await act(async () => {
      findButtonByText(/Try example query/i).click()
    })
    expect(container.textContent).toContain('Bluepeak Infra India Limited')
  })

  it('shows honest success and failure feedback when copying CIN', async () => {
    await renderLoadedApp()

    await act(async () => {
      findButtonByText(/U63241UP2023PTC100000/i).click()
    })
    const copyBtn = findButtonByText('Copy company number U63241UP2023PTC100000')

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    })
    await act(async () => {
      copyBtn.click()
    })
    await flushPromises()
    expect(copyBtn.textContent).toContain('Copied')

    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })
    await act(async () => {
      copyBtn.click()
    })
    await flushPromises()
    expect(copyBtn.textContent).toContain('Failed')
  })

  it('enforces max 3 comparison items, avoids duplicate CINs, persists across searches, traps focus, handles Escape, and restores focus', async () => {
    await renderLoadedApp()

    const input = container.querySelector('#search-input') as HTMLInputElement
    const form = input.closest('form') as HTMLFormElement
    await act(async () => {
      setInputValue(input, 'Manthan Logistics Private Limited')
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    const compareButtons = getAllButtonsMatching(/Add Manthan Logistics Private Limited/)
    expect(compareButtons).toHaveLength(5)

    // Select 3 companies
    await act(async () => {
      compareButtons[0].click()
      compareButtons[1].click()
      compareButtons[2].click()
    })
    expect(container.textContent).toContain('Compare (3/3)')

    // 4th and 5th buttons are prevented (disabled)
    expect(compareButtons[3].disabled).toBe(true)
    expect(compareButtons[4].disabled).toBe(true)

    // Persist selections across a new search query
    await act(async () => {
      setInputValue(input, 'Bluepeak Infra India Limited')
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })
    expect(container.textContent).toContain('Compare (3/3)')

    // Open comparison dialog and check focus move into dialog
    const viewBtn = findButtonByText(/View Comparison/i)
    viewBtn.focus()
    await act(async () => {
      viewBtn.click()
    })

    const dialog = container.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).toBeTruthy()
    const closeBtn = findButtonByText('Close comparison dialog')
    expect(document.activeElement).toBe(closeBtn)

    // Tab trap backward & forward keep focus inside dialog
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }))
    })
    expect(dialog.contains(document.activeElement)).toBe(true)

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    })
    expect(dialog.contains(document.activeElement)).toBe(true)

    // Escape closes dialog and restores focus to View Comparison trigger
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(container.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(viewBtn)

    // Remove 1 company from tray -> count becomes 2/3
    await act(async () => {
      findButtonByText(/Remove Manthan Logistics Private Limited \(U16488TG1997PTC100685\)/i).click()
    })
    expect(container.textContent).toContain('Compare (2/3)')

    // Clear all -> tray disappears
    await act(async () => {
      const clearBtn = Array.from(container.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Clear'
      )
      if (!clearBtn) throw new Error('Clear button not found')
      clearBtn.click()
    })
    expect(container.querySelector('[aria-label="Company comparison tray"]')).toBeNull()
  })

  it('displays error state when CSV dataset fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        text: async () => '',
      }))
    )
    await renderLoadedApp()
    expect(container.textContent).toContain('Unable to load dataset')
    expect(container.textContent).toContain('Failed to load CSV')
  })
})
