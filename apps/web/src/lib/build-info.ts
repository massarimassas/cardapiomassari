function normalizeCommit(commit: string) {
  const normalized = commit.trim();

  if (!normalized || normalized === 'local') {
    return 'local';
  }

  return normalized.slice(0, 7);
}

export const buildInfo = {
  builtAt: __MASSARI_BUILD_TIME__,
  commit: normalizeCommit(__MASSARI_BUILD_COMMIT__),
} as const;
