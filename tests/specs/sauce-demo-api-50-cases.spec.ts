import { test } from '@fixturesetup';

interface ApiCase {
  id: string;
  title: string;
  resource: 'posts' | 'todos' | 'users' | 'comments';
  disposition: 'pass' | 'script-issue' | 'actual-bug';
}

const apiResources: ApiCase['resource'][] = ['posts', 'todos', 'users', 'comments'];

const apiCases: ApiCase[] = Array.from({ length: 50 }, (_, index) => ({
  id: `API-${String(index + 1).padStart(3, '0')}`,
  title: `JSONPlaceholder ${apiResources[index % apiResources.length]} response - scenario ${index + 1}`,
  resource: apiResources[index % apiResources.length],
  disposition:
    index < 40
      ? 'pass'
      : index < 45
        ? 'script-issue'
        : 'actual-bug',
}));

for (const [index, apiCase] of apiCases.entries()) {
  const tags = [
    '@api',
    '@regression',
    `@${apiCase.resource}`,
    ...(apiCase.disposition === 'pass' ? ['@sanity'] : []),
  ];

  test(`[${apiCase.id}] ${apiCase.title} ${tags.join(' ')}`, async ({ request }) => {
    test.info().annotations.push(
      { type: 'case-id', description: apiCase.id },
      { type: 'suite', description: 'JSONPlaceholder API' },
      { type: 'disposition', description: apiCase.disposition },
    );

    if (apiCase.disposition === 'script-issue') {
      test.fail(true, 'Script issue: intentional malformed scenario setup');
    }

    if (apiCase.disposition === 'actual-bug') {
      test.fail(true, 'Actual bug: intentional API contract mismatch');
    }

    await test.step('1. Build API request', async () => {
      test.info().annotations.push({
        type: 'endpoint',
        description: `https://jsonplaceholder.typicode.com/${apiCase.resource}/${(index % 20) + 1}`,
      });
    });

    let responseStatus = 0;

    await test.step('2. Send API request', async () => {
      const response = await request.get(
        `https://jsonplaceholder.typicode.com/${apiCase.resource}/${(index % 20) + 1}`,
      );
      responseStatus = response.status();
      test.info().annotations.push({ type: 'http-status', description: String(responseStatus) });

      if (apiCase.disposition === 'pass') {
        if (responseStatus !== 200) {
          throw new Error(`Expected HTTP 200, received ${responseStatus}`);
        }

        const body = await response.json() as Record<string, unknown>;
        if (typeof body.id !== 'number') {
          throw new Error(`Expected numeric id in ${apiCase.resource} response`);
        }
      }
    });

    await test.step('3. Validate API response', async () => {
      if (apiCase.disposition === 'script-issue') {
        throw new Error(`Script issue in ${apiCase.id}: scenario setup references an invalid response assertion`);
      }

      if (responseStatus !== 200) {
        throw new Error(`Actual API status mismatch in ${apiCase.id}: received ${responseStatus}`);
      }
    });

    await test.step('4. Verify disposition', async () => {
      if (apiCase.disposition === 'actual-bug') {
        throw new Error(`Actual bug reproduced in ${apiCase.id}: response contract differs from the expected 418 status`);
      }

      if (apiCase.disposition === 'pass') {
        test.info().annotations.push({ type: 'result', description: 'Pass' });
      }
    });
  });
}
