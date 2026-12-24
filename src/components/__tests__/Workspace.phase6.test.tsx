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

function findButton(matcher: (b: HTMLButtonElement) => boolean, description: string): HTMLButtonElement {
  const found = Array.from(container.querySelectorAll('button')).find(matcher)
  if (!found) throw new Error(`Button not found: ${description}`)
  return found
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

describe('Workspace Navigation & Card-Only Results', () => {
  it('renders Company Directory heading and uses responsive CompanyCard grid with no Table/Cards toggle', async () => {
    await renderLoadedApp()

    const h1 = container.querySelector('h1')
    expect(h1?.textContent?.trim()).toBe('Company Directory')

    await act(async () => {
      findButton((b) => (b.textContent ?? '').includes('Manthan Logistics Private Limited'), 'Manthan example').click()
    })

    // No view-mode toggle and no search-results table
    expect(container.querySelector('[aria-label="Result view mode"]')).toBeNull()
    expect(container.querySelector('section[aria-label="Search results"] table')).toBeNull()

    const cards = container.querySelectorAll('section[aria-label="Search results"] article')
    expect(cards).toHaveLength(5)

    const grid = cards[0].parentElement
    expect(grid?.className).toContain('grid-cols-1')
    expect(grid?.className).toContain('md:grid-cols-2')
    expect(grid?.className).toContain('xl:grid-cols-3')
  })

  it('constrains single search result card width and avoids highlighting generic legal suffixes', async () => {
    await renderLoadedApp()

    await act(async () => {
      findButton((b) => (b.textContent ?? '').includes('Manthan Logistics Private Limited'), 'Manthan example').click()
    })
    const marks = Array.from(container.querySelectorAll('section[aria-label="Search results"] article h3 mark')).map(
      (m) => m.textContent
    )
    expect(marks.length).toBeGreaterThan(0)
    expect(marks.every((t) => !/private|limited/i.test(t ?? ''))).toBe(true)

    await act(async () => {
      findButton((b) => (b.textContent ?? '').includes('Bluepeak Infra India Limited'), 'Bluepeak example').click()
    })
    const singleCards = container.querySelectorAll('section[aria-label="Search results"] article')
    expect(singleCards).toHaveLength(1)
    expect(singleCards[0].parentElement?.className).toContain('max-w-lg')
  })

  it('renders full Compare Companies sidebar label without truncate class and updates counter', async () => {
    await renderLoadedApp()

    const compareNav = findButton(
      (b) => (b.textContent ?? '').includes('Compare Companies'),
      'Compare Companies nav'
    )
    expect(compareNav.innerHTML).not.toContain('truncate')
    expect(compareNav.textContent).toContain('0/3')

    await act(async () => {
      findButton((b) => (b.textContent ?? '').includes('Bluepeak Infra India Limited'), 'Bluepeak example').click()
    })
    await act(async () => {
      findButton((b) => (b.getAttribute('aria-label') ?? '').startsWith('Add Bluepeak Infra India Limited'), 'Compare button').click()
    })
    expect(compareNav.textContent).toContain('1/3')
  })

  it('navigates to Dataset Overview and lets users click a state row to filter search', async () => {
    await renderLoadedApp()

    const overviewNav = findButton(
      (b) => (b.textContent ?? '').trim() === 'Dataset Overview',
      'Dataset Overview nav'
    )
    await act(async () => {
      overviewNav.click()
    })

    expect(container.querySelector('h1')?.textContent?.trim()).toBe('Dataset Overview')
    expect(container.textContent).toContain('Status Distribution')
    expect(container.textContent).toContain('Records by State / Union Territory')
    expect(container.textContent).toContain('Most Frequent Duplicate Names')

    // Click Maharashtra row to jump directly to filtered Company Directory
    await act(async () => {
      findButton((b) => (b.textContent ?? '').trim() === 'Maharashtra', 'Maharashtra state row').click()
    })

    expect(container.querySelector('h1')?.textContent?.trim()).toBe('Company Directory')
    expect(findButton((b) => b.getAttribute('aria-label') === 'Remove state filter: Maharashtra', 'state chip')).toBeTruthy()
  })

  it('handles Compare Companies sidebar nav with helpful notice when empty and opens dialog when selected', async () => {
    await renderLoadedApp()

    const compareNav = findButton(
      (b) => (b.textContent ?? '').includes('Compare Companies'),
      'Compare Companies nav'
    )
    await act(async () => {
      compareNav.click()
    })
    expect(container.textContent).toContain('Select up to 3 companies from search results')

    await act(async () => {
      findButton((b) => (b.textContent ?? '').includes('Bluepeak Infra India Limited'), 'Bluepeak example').click()
    })
    await act(async () => {
      findButton((b) => (b.getAttribute('aria-label') ?? '').startsWith('Add Bluepeak Infra India Limited'), 'Compare button').click()
    })
    await act(async () => {
      compareNav.click()
    })
    // ComparisonPanel preserves its side-by-side table on desktop
    expect(container.querySelector('[role="dialog"] table')).toBeTruthy()
  })

  it('opens and closes mobile navigation drawer via button and Escape key', async () => {
    await renderLoadedApp()

    await act(async () => {
      findButton((b) => b.getAttribute('aria-label') === 'Open navigation menu', 'Open drawer').click()
    })
    expect(container.querySelector('[aria-label="Workspace navigation drawer"]')).toBeTruthy()

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(container.querySelector('[aria-label="Workspace navigation drawer"]')).toBeNull()
  })
})
