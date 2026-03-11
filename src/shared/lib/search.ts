export function normalizeSearchValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSearchQuery(query: string) {
  const normalized = normalizeSearchValue(query);

  if (!normalized) {
    return [];
  }

  return normalized.split(" ").filter(Boolean);
}

export function matchesSearchQuery(values: string[], query: string) {
  const tokens = tokenizeSearchQuery(query);

  if (!tokens.length) {
    return true;
  }

  const haystack = normalizeSearchValue(values.join(" "));

  return tokens.every((token) => haystack.includes(token));
}

export function scoreSearchQuery({
  query,
  primaryValues,
  secondaryValues = [],
}: {
  query: string;
  primaryValues: string[];
  secondaryValues?: string[];
}) {
  const tokens = tokenizeSearchQuery(query);

  if (!tokens.length) {
    return 0;
  }

  const normalizedQuery = normalizeSearchValue(query);
  const primary = normalizeSearchValue(primaryValues.join(" "));
  const secondary = normalizeSearchValue(secondaryValues.join(" "));
  let score = 0;

  if (primary.includes(normalizedQuery)) {
    score += 24;
  }

  if (primary.startsWith(normalizedQuery)) {
    score += 12;
  }

  tokens.forEach((token) => {
    if (primary.includes(token)) {
      score += 6;
    }

    if (secondary.includes(token)) {
      score += 3;
    }
  });

  return score;
}
