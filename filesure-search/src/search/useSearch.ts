// Phase 2 Search Engine
// Companies passed in from outside; CSV loading separate
import Fuse from "fuse.js";
import type { Company, DatasetStats } from "../types/company";

const fuseIndexCache = new WeakMap<Company[], Fuse<Company>>();

function getFuseIndex(companies: Company[]): Fuse<Company> {
  let index = fuseIndexCache.get(companies);
  if (!index) {
    index = new Fuse(companies, {
      keys: [
        { name: "company_number", weight: 3 },
        { name: "name", weight: 2 },
        { name: "old_name", weight: 1.5 },
      ],
      threshold: 0.35,
      ignoreLocation: true,
      includeScore: true,
      minMatchCharLength: 2,
    });
    fuseIndexCache.set(companies, index);
  }
  return index;
}

export interface SearchFilters {
  state?: string;
  status?: string;
}

export interface SearchResultMetadata {
  matchType: string;
  matchedField: string;
  formerName: string | null;
  explanation: string;
}

export interface SearchResultItem {
  company: Company;
  matchType: string;
  metadata: SearchResultMetadata;
}

export interface SearchResults {
  results: SearchResultItem[];
  stats: DatasetStats;
  query: string;
}

function normalizeQuery(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ").replace(/[^\w\s]/g, "").trim();
}

function getNameStem(name: string): string {
  return normalizeQuery(name)
    .replace(/\b(private limited|pvt ltd|limited|ltd)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fuzzyScore(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  var aLower = a.toLowerCase();
  var bLower = b.toLowerCase();
  if (aLower.includes(bLower) || bLower.includes(aLower)) return 0.7;
  var longer = aLower.length > bLower.length ? aLower : bLower;
  var shorter = aLower.length > bLower.length ? bLower : aLower;
  var matches = 0;
  for (var i = 0; i < shorter.length; i++) { if (longer[i] === shorter[i]) matches++; }
  return longer.length > 0 ? matches / longer.length : 0;
}

function performFuzzyMatch(companies: Company[], query: string): Array<{ company: Company; score: number }> {
  const results: Array<{ company: Company; score: number }> = [];
  var qLower = query.toLowerCase();
  for (var i = 0; i < companies.length; i++) {
    var c = companies[i];
    var bestScore = 0;
    var nameScore = fuzzyScore(c.name.toLowerCase(), qLower);
    if (nameScore > bestScore) bestScore = nameScore;
    if (c.old_name) { var oldScore = fuzzyScore(c.old_name.toLowerCase(), qLower); if (oldScore > bestScore) bestScore = oldScore; }
    var cinScore = fuzzyScore(c.company_number.toLowerCase(), qLower);
    if (cinScore > bestScore) bestScore = cinScore;
    var stateScore = fuzzyScore(c.state.toLowerCase(), qLower);
    if (stateScore > bestScore) bestScore = stateScore;
    if (bestScore >= 0.5) results.push({ company: c, score: bestScore });
  }
  results.sort(function (a, b) { return b.score - a.score; });
  return results;
}

export function performSearch(companies: Company[], rawQuery: string, filters: SearchFilters = {}): SearchResults {
  // -- Step 1: normalize query --
  var query = rawQuery.trim();
  var hasFilters = Boolean(filters.state || filters.status);
  if (!query) {
    if (!hasFilters) {
      return { results: [], stats: { totalRecords: 0, uniqueCompanyNumbers: 0, uniqueNames: 0, recordsWithOldName: 0, recordsWithoutOldName: 0, statesCount: 0, statusesCount: 0 }, query: "" };
    }
    var filterOnly = companies.filter(function (c) {
      if (filters.state && c.state !== filters.state) return false;
      if (filters.status && c.status !== filters.status) return false;
      return true;
    });
    var filterOnlyResults: SearchResultItem[] = filterOnly.map(function (c) {
      var parts: string[] = ["Filtered result"];
      if (filters.state) parts.push("In " + c.state);
      if (filters.status) parts.push("Status: " + c.status);
      return {
        company: c,
        matchType: "filter_only",
        metadata: {
          matchType: "filter_only",
          matchedField: "filters",
          formerName: c.old_name,
          explanation: parts.join(" | "),
        },
      };
    });
    var foUniqueCN = new Set(filterOnly.map(function (c) { return c.company_number; })).size;
    var foUniqueNames = new Set(filterOnly.map(function (c) { return c.name; })).size;
    var foWithOld = filterOnly.filter(function (c) { return c.old_name !== null; }).length;
    var foWithoutOld = filterOnly.filter(function (c) { return c.old_name === null; }).length;
    var foStates = new Set(filterOnly.map(function (c) { return c.state; })).size;
    var foStatuses = new Set(filterOnly.map(function (c) { return c.status; })).size;
    return {
      results: filterOnlyResults,
      stats: { totalRecords: filterOnlyResults.length, uniqueCompanyNumbers: foUniqueCN, uniqueNames: foUniqueNames, recordsWithOldName: foWithOld, recordsWithoutOldName: foWithoutOld, statesCount: foStates, statusesCount: foStatuses },
      query: "",
    };
  }
  if (query.length > 100) {
    return { results: [], stats: { totalRecords: 0, uniqueCompanyNumbers: 0, uniqueNames: 0, recordsWithOldName: 0, recordsWithoutOldName: 0, statesCount: 0, statusesCount: 0 }, query };
  }
  var normalizedQuery = normalizeQuery(query);

  // Stage 1: Exact company number
  var exactCIN: Company[] = [];
  for (var i = 0; i < companies.length; i++) {
    if (companies[i].company_number.toLowerCase() === normalizedQuery) exactCIN.push(companies[i]);
  }

  // Stage 2: Exact name (normalized to handle punctuation like parentheses)
  var exactName: Company[] = [];
  for (var i = 0; i < companies.length; i++) {
    if (normalizeQuery(companies[i].name) === normalizedQuery) exactName.push(companies[i]);
  }

  // Stage 3: Exact former name (normalized to handle punctuation)
  var exactOldName: Company[] = [];
  for (var i = 0; i < companies.length; i++) {
    var oldName = companies[i].old_name;
    if (oldName !== null && normalizeQuery(oldName) === normalizedQuery) exactOldName.push(companies[i]);
  }

  // Combine in priority order, deduplicate
  var allMatched: Company[];
  if (exactCIN.length > 0) {
    allMatched = exactCIN;
  } else if (exactName.length > 0 || exactOldName.length > 0) {
    // Include both current and former exact matches so collisions are not hidden
    allMatched = exactName.concat(exactOldName);
  } else if (normalizedQuery.length < 2) {
    // Avoid noisy fuzzy results for single-character queries
    allMatched = [];
    for (var i = 0; i < companies.length; i++) {
      var c = companies[i];
      if (tokenizeName(c.name).some(function (t: string) { return t.startsWith(normalizedQuery); })) {
        allMatched.push(c);
      }
    }
  } else {
    // Stage 4: Weighted Bitap fuzzy search via Fuse.js (handles typos, insertions,
    // deletions, transpositions, partial names, former names, and CIN typos)
    var fuseResults = getFuseIndex(companies).search(query);
    allMatched = fuseResults.map(function (r) { return r.item; });
  }
  var seenNums: string[] = [];
  var deduped = allMatched.filter(function (c) {
    if (seenNums.indexOf(c.company_number) >= 0) return false;
    seenNums.push(c.company_number);
    return true;
  });

  // Generate metadata
  var withMeta = deduped.map(function (c) {
    var matchType, matchedField, explanation;
    if (c.company_number.toLowerCase() === normalizedQuery) {
      matchType = "exact_company_number"; matchedField = "company_number"; explanation = "Exact company number match: " + c.company_number;
    }
    else if (normalizeQuery(c.name) === normalizedQuery) {
      matchType = "exact_current_name"; matchedField = "name"; explanation = "Exact name match: " + c.name;
    }
    else if (c.old_name !== null && normalizeQuery(c.old_name) === normalizedQuery) {
      matchType = "exact_former_name"; matchedField = "old_name"; explanation = "Former name match: previously known as " + c.old_name;
    }
    else if (c.name.toLowerCase().startsWith(normalizedQuery)) {
      matchType = "prefix_token"; matchedField = "name (prefix)"; explanation = "Name prefix match: \"" + c.name + "\" starts with \"" + normalizedQuery + "\"";
    }
    else {
      matchType = "fuzzy_name"; matchedField = "name";
      explanation = "Fuzzy name match: \"" + c.name + "\" approximately matches \"" + normalizedQuery + "\"";
    }
    var explanationParts = [explanation];
    if (c.old_name !== null) explanationParts.push("Originally: " + c.old_name);
    if (filters.state && c.state === filters.state) explanationParts.push("In " + c.state);
    var metadata: SearchResultMetadata = { matchType: matchType, matchedField: matchedField, formerName: c.old_name, explanation: explanationParts.join(" | ") };
    return { company: c, matchType: matchType, metadata: metadata };
  });

  // Apply filters
  var filtered = withMeta;
  if (filters.state) filtered = filtered.filter(function (r) { return r.company.state === filters.state; });
  if (filters.status) filtered = filtered.filter(function (r) { return r.company.status === filters.status; });

  // Compute stats
  var finalUniqueCN = new Set(filtered.map(function (r) { return r.company.company_number; })).size;
  var finalUniqueNames = new Set(filtered.map(function (r) { return r.company.name; })).size;
  var finalRO = filtered.filter(function (r) { return r.company.old_name !== null; }).length;
  var finalRNO = filtered.filter(function (r) { return r.company.old_name === null; }).length;
  var finalStates = new Set(filtered.map(function (r) { return r.company.state; }));
  var finalStatuses = new Set(filtered.map(function (r) { return r.company.status; }));

  return { results: filtered, stats: { totalRecords: filtered.length, uniqueCompanyNumbers: finalUniqueCN, uniqueNames: finalUniqueNames, recordsWithOldName: finalRO, recordsWithoutOldName: finalRNO, statesCount: finalStates.size, statusesCount: finalStatuses.size }, query: rawQuery };
}

function tokenizeName(name: string): string[] {
  return name.trim().toLowerCase().split(/\s+/).filter(function (t: string) { return t.length > 0; });
}

// Export utilities
export { normalizeQuery, getNameStem, fuzzyScore, performFuzzyMatch };