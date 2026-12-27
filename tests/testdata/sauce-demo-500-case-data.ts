export type CaseCategory =
  | 'valid'
  | 'invalid'
  | 'flaky'
  | 'deprecated'
  | 'actual-bug'
  | 'exception'
  | 'network';

export type CaseDisposition = 'pass' | 'actual-bug' | 'flaky' | 'skip';

export interface SauceDemoCase {
  id: string;
  category: CaseCategory;
  title: string;
  disposition: CaseDisposition;
  tags: string[];
  reason: string;
}

const categoryDistribution: ReadonlyArray<{
  category: CaseCategory;
  passCount: number;
  failCount: number;
}> = [
  { category: 'valid', passCount: 200, failCount: 0 },
  { category: 'invalid', passCount: 0, failCount: 70 },
  { category: 'flaky', passCount: 0, failCount: 45 },
  { category: 'deprecated', passCount: 0, failCount: 35 },
  { category: 'actual-bug', passCount: 0, failCount: 50 },
  { category: 'exception', passCount: 0, failCount: 50 },
  { category: 'network', passCount: 0, failCount: 50 },
];

const categoryPrefix: Record<CaseCategory, string> = {
  valid: 'VAL',
  invalid: 'INV',
  flaky: 'FLK',
  deprecated: 'DEP',
  'actual-bug': 'BUG',
  exception: 'EXC',
  network: 'NET',
};

const categoryTag: Record<CaseCategory, string> = {
  valid: '@valid',
  invalid: '@invalid',
  flaky: '@flaky',
  deprecated: '@deprecated',
  'actual-bug': '@bug',
  exception: '@exception',
  network: '@network',
};

const validSubjects = [
  'login',
  'logout',
  'product sorting',
  'product details',
  'add to cart',
  'remove from cart',
  'cart quantity',
  'checkout',
  'order confirmation',
  'menu navigation',
] as const;

const invalidSubjects = [
  'empty username',
  'empty password',
  'whitespace username',
  'whitespace password',
  'unknown username',
  'unknown password',
  'SQL-like username',
  'oversized username',
  'missing required field',
  'unsupported character input',
] as const;

const flakySubjects = [
  'first response only',
  'delayed cart update',
  'late sorting render',
  'intermittent route response',
  'unstable inventory order',
  'temporary API timeout',
  'retry after transient failure',
  'late menu animation',
  'race in cart removal',
  'duplicate click timing',
] as const;

const deprecatedSubjects = [
  'removed login endpoint',
  'obsolete inventory route',
  'deprecated cart selector',
  'retired checkout field',
  'legacy menu action',
  'removed image endpoint',
  'deprecated sorting parameter',
  'old confirmation route',
  'legacy logout route',
  'retired API version',
] as const;

const bugSubjects = [
  'cart count mismatch',
  'incorrect sort order',
  'checkout total mismatch',
  'removed item remains visible',
  'wrong product details',
  'login state leak',
  'menu closes unexpectedly',
  'confirmation fields differ',
  'duplicate cart row',
  'inventory image mismatch',
] as const;

const exceptionSubjects = [
  'malformed JSON',
  'unexpected null payload',
  'missing inventory array',
  'invalid cart state',
  'corrupted checkout response',
  'unexpected status shape',
  'duplicate response id',
  'unsupported enum value',
  'exception in sorting data',
  'invalid confirmation payload',
] as const;

const networkSubjects = [
  'HTTP 300 response',
  'HTTP 301 redirect',
  'HTTP 302 redirect',
  'HTTP 307 redirect',
  'HTTP 308 redirect',
  'HTTP 400 response',
  'HTTP 401 response',
  'HTTP 404 response',
  'HTTP 500 response',
  'HTTP 503 response',
  'connection aborted',
  'request timeout',
] as const;

const subjectByCategory: Record<CaseCategory, readonly string[]> = {
  valid: validSubjects,
  invalid: invalidSubjects,
  flaky: flakySubjects,
  deprecated: deprecatedSubjects,
  'actual-bug': bugSubjects,
  exception: exceptionSubjects,
  network: networkSubjects,
};

function createCase(category: CaseCategory, index: number, disposition: CaseDisposition): SauceDemoCase {
  const subjects = subjectByCategory[category];
  const subject = subjects[index % subjects.length];
  const id = `${categoryPrefix[category]}-${String(index + 1).padStart(3, '0')}`;
  const dispositionTag =
    disposition === 'actual-bug'
      ? '@fail'
      : disposition === 'flaky'
        ? '@flaky'
        : disposition === 'skip'
          ? '@skip'
          : '@pass';

  return {
    id,
    category,
    title: `${subject} - scenario ${index + 1}`,
    disposition,
    tags: ['@sauce-demo', categoryTag[category], dispositionTag],
    reason:
      disposition === 'pass'
        ? 'Control scenario is expected to pass'
        : disposition === 'actual-bug'
          ? `Intentional actual-bug scenario: ${category}`
          : disposition === 'flaky'
            ? `Intentional flaky scenario: ${category}`
            : `Skipped scenario: ${category}`,
  };
}

function buildCaseRegistry(): SauceDemoCase[] {
  const registry: SauceDemoCase[] = [];

  for (const distribution of categoryDistribution) {
    for (let index = 0; index < distribution.passCount; index += 1) {
      registry.push(createCase(distribution.category, index, 'pass'));
    }

    for (let index = 0; index < distribution.failCount; index += 1) {
      const dispositionIndex = registry.filter(caseRecord => caseRecord.disposition !== 'pass').length % 3;
      const disposition: CaseDisposition =
        dispositionIndex === 0 ? 'actual-bug' : dispositionIndex === 1 ? 'flaky' : 'skip';
      registry.push(createCase(distribution.category, index, disposition));
    }
  }

  return registry;
}

export const sauceDemo500Cases = buildCaseRegistry();

export const sauceDemo500CaseSummary = {
  total: sauceDemo500Cases.length,
  pass: sauceDemo500Cases.filter(caseRecord => caseRecord.disposition === 'pass').length,
  actualBug: sauceDemo500Cases.filter(caseRecord => caseRecord.disposition === 'actual-bug').length,
  flaky: sauceDemo500Cases.filter(caseRecord => caseRecord.disposition === 'flaky').length,
  skip: sauceDemo500Cases.filter(caseRecord => caseRecord.disposition === 'skip').length,
} as const;
