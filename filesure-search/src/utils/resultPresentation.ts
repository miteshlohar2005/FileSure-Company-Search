import type { SearchFilters, SearchResultItem } from '../search/useSearch'

export const MAX_QUERY_LENGTH = 100
export const MAX_COMPARE_ITEMS = 3

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function formatInrCurrency(amount: number): string {
  return inrFormatter.format(amount)
}

export function formatIncorporationDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return dateFormatter.format(parsed)
}

/**
 * Shows a subtle "Best match" label only for the highest-ranked approximate
 * (fuzzy or prefix) result when multiple results exist and there are not
 * multiple exact matches. Never implies legal verification or certainty.
 */
export function shouldShowBestMatch(results: SearchResultItem[], index: number): boolean {
  if (index !== 0 || results.length < 2) return false
  const exactCount = results.filter(
    (r) =>
      r.matchType === 'exact_company_number' ||
      r.matchType === 'exact_current_name' ||
      r.matchType === 'exact_former_name'
  ).length
  if (exactCount > 1) return false
  const firstType = results[0].matchType
  return firstType === 'fuzzy_name' || firstType === 'prefix_token'
}

function overlapScore(candidate: string | null, rawQuery: string): number {
  if (!candidate) return 0
  const c = candidate.toLowerCase().replace(/[^a-z0-9]/g, '')
  const q = rawQuery.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (q.length < 2 || c.length < 2) return 0
  if (c.includes(q) || q.includes(c)) return 1
  const tokens = rawQuery
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 3)
  if (tokens.length === 0) return 0
  const lowerCandidate = candidate.toLowerCase()
  const matched = tokens.filter((t) => lowerCandidate.includes(t)).length
  return matched / tokens.length
}

function resemblesCin(companyNumber: string, rawQuery: string): boolean {
  const c = companyNumber.toLowerCase().replace(/[^a-z0-9]/g, '')
  const q = rawQuery.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (q.length < 5 || !/\d/.test(q)) return false
  if (c.includes(q) || q.includes(c)) return true
  const minLen = Math.min(c.length, q.length)
  const maxLen = Math.max(c.length, q.length)
  let matches = 0
  for (let i = 0; i < minLen; i++) {
    if (c[i] === q[i]) matches++
  }
  if (maxLen > 0 && matches / maxLen >= 0.7) return true
  if (c.length - q.length === 1 && c.slice(1) === q) return true
  return false
}

/**
 * Translates technical search metadata into concise, plain-language text.
 */
export function getFriendlyExplanation(
  item: SearchResultItem,
  rawQuery: string,
  filters: SearchFilters
): string {
  const { company, matchType } = item
  const query = rawQuery.trim()

  switch (matchType) {
    case 'exact_company_number':
      return 'Matches the exact company number (CIN).'
    case 'exact_current_name':
      return 'Matches the registered company name.'
    case 'exact_former_name':
      return 'Matches a former registered name.'
    case 'prefix_token':
      return 'Starts with your search term.'
    case 'filter_only': {
      const parts: string[] = []
      if (filters.state) parts.push(filters.state)
      if (filters.status) parts.push(filters.status)
      return parts.length > 0
        ? `Matches your filters (${parts.join(', ')}).`
        : 'Matches your selected filters.'
    }
    default: {
      if (resemblesCin(company.company_number, query)) {
        return 'Close match to the company number (CIN).'
      }
      const oldScore = overlapScore(company.old_name, query)
      const nameScore = overlapScore(company.name, query)
      if (company.old_name && oldScore > nameScore && oldScore > 0) {
        return 'Close match to the former registered name.'
      }
      return 'Similar to the registered company name.'
    }
  }
}

export interface HighlightSegment {
  text: string
  matched: boolean
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export interface HighlightOptions {
  ignoreLegalSuffixes?: boolean
}

const GENERIC_LEGAL_SUFFIX_TOKENS = new Set(['private', 'limited', 'pvt', 'ltd', 'llp'])
const TRAILING_LEGAL_SUFFIX_RE = /\s+(?:private\s+limited|pvt\.?\s*ltd\.?|limited|ltd\.?|llp)$/i

/**
 * Splits a company name or former name into matched / unmatched segments for
 * subtle visual highlighting without altering the original casing or text.
 */
export function getHighlightSegments(
  text: string,
  rawQuery: string,
  options?: HighlightOptions
): HighlightSegment[] {
  const query = rawQuery.trim()
  if (!text || query.length < 2) {
    return [{ text, matched: false }]
  }

  const ignoreSuffixes = Boolean(options?.ignoreLegalSuffixes)

  // Prefer highlighting the full query substring when present directly
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const directIdx = lowerText.indexOf(lowerQuery)
  if (directIdx >= 0) {
    let matchEnd = directIdx + query.length
    if (ignoreSuffixes) {
      const matchedSlice = text.slice(directIdx, matchEnd)
      const trimmedSlice = matchedSlice.replace(TRAILING_LEGAL_SUFFIX_RE, '')
      if (trimmedSlice.trim().length >= 2) {
        matchEnd = directIdx + trimmedSlice.length
      }
    }
    const segments: HighlightSegment[] = []
    if (directIdx > 0) {
      segments.push({ text: text.slice(0, directIdx), matched: false })
    }
    segments.push({ text: text.slice(directIdx, matchEnd), matched: true })
    if (matchEnd < text.length) {
      segments.push({ text: text.slice(matchEnd), matched: false })
    }
    return segments
  }

  // Otherwise highlight matching alphanumeric query tokens (>= 2 chars)
  const rawTokens = Array.from(
    new Set(
      query
        .split(/\s+/)
        .map((token) => token.replace(/^[^\w]+|[^\w]+$/g, ''))
        .filter((token) => token.length >= 2)
    )
  )

  const meaningfulTokens = ignoreSuffixes
    ? rawTokens.filter((token) => !GENERIC_LEGAL_SUFFIX_TOKENS.has(token.toLowerCase()))
    : rawTokens

  const uniqueTokens = (meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens).sort(
    (a, b) => b.length - a.length
  )

  if (uniqueTokens.length === 0) {
    return [{ text, matched: false }]
  }

  const pattern = new RegExp(`(${uniqueTokens.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(pattern)
  const tokenSet = new Set(uniqueTokens.map((t) => t.toLowerCase()))

  const result: HighlightSegment[] = []
  for (const part of parts) {
    if (!part) continue
    result.push({
      text: part,
      matched: tokenSet.has(part.toLowerCase()),
    })
  }

  return result.length > 0 ? result : [{ text, matched: false }]
}

/**
 * Generates clear, human-readable duplicate summary messaging dynamically
 * from the active result list.
 */
export function getDuplicateSummaryMessage(results: SearchResultItem[]): string | null {
  if (results.length < 2) return null

  const counts = new Map<string, number>()
  for (const item of results) {
    counts.set(item.company.name, (counts.get(item.company.name) ?? 0) + 1)
  }

  const duplicateGroups = Array.from(counts.values()).filter((count) => count > 1)
  if (duplicateGroups.length === 0) return null

  if (counts.size === 1) {
    return `${results.length} companies share this registered name.`
  }

  const affectedRecords = duplicateGroups.reduce((sum, count) => sum + count, 0)
  const groupWord = duplicateGroups.length === 1 ? 'name group' : 'name groups'
  return `${affectedRecords} companies share a registered name across ${duplicateGroups.length} duplicate ${groupWord}.`
}
