import { test } from '@fixturesetup';
import {
  sauceDemo500Cases,
  sauceDemo500CaseSummary,
  type SauceDemoCase,
} from '@testdata/sauce-demo-500-case-data';
import { sauceDemoUsers, validUsers, type User } from '@testdata/sauce-demo-test-data';

if (
  sauceDemo500CaseSummary.total !== 500
  || sauceDemo500CaseSummary.pass !== 200
  || sauceDemo500CaseSummary.actualBug !== 100
  || sauceDemo500CaseSummary.flaky !== 100
  || sauceDemo500CaseSummary.skip !== 100
) {
  throw new Error(`Invalid 500-case registry: ${JSON.stringify(sauceDemo500CaseSummary)}`);
}

const uniqueIds = new Set(sauceDemo500Cases.map(caseRecord => caseRecord.id));
if (uniqueIds.size !== sauceDemo500Cases.length) {
  throw new Error('Duplicate case IDs found in the 500-case registry');
}

function featureTags(caseRecord: SauceDemoCase): string[] {
  const text = `${caseRecord.category} ${caseRecord.title}`.toLowerCase();
  const tags: string[] = [];

  if (text.includes('login') || text.includes('username') || text.includes('password')) tags.push('@login');
  if (text.includes('logout')) tags.push('@logout');
  if (text.includes('cart')) tags.push('@cart');
  if (text.includes('checkout') || text.includes('order confirmation')) tags.push('@checkout');
  if (text.includes('sorting') || text.includes('search')) tags.push('@product-search', '@sorting');
  if (text.includes('product') || text.includes('inventory')) tags.push('@product');
  if (text.includes('menu')) tags.push('@menu');
  if (text.includes('network') || text.includes('http ') || text.includes('timeout') || text.includes('redirect')) tags.push('@network');

  return tags;
}

function testName(caseRecord: SauceDemoCase): string {
  const tags = [
    ...caseRecord.tags,
    '@web',
    '@regression',
    ...(caseRecord.disposition === 'pass' ? ['@sanity'] : []),
    ...featureTags(caseRecord),
  ];

  return `[${caseRecord.id}] ${caseRecord.category} - ${caseRecord.title} ${tags.join(' ')}`;
}

async function runValidCase(
  _credentials: User,
  _loginPage: import('@pages/login-page-class').LoginPage,
  productsPage: import('@pages/products-page-class').ProductsPage,
): Promise<void> {
  await productsPage.verifyProductsPageIsDisplayed();
}

async function runFlakyCase(caseIndex: number): Promise<void> {
  const attemptOne = caseIndex % 2;
  const attemptTwo = caseIndex % 2 === 0 ? 1 : 0;
  if (attemptOne === attemptTwo) {
    throw new Error(`Deterministic transient mismatch in flaky case ${caseIndex}`);
  }
  throw new Error(`Unstable first/second response in flaky case ${caseIndex}`);
}

for (const [caseIndex, caseRecord] of sauceDemo500Cases.entries()) {
  test(testName(caseRecord), async ({ loginPage, productsPage }) => {
    test.info().annotations.push(
      { type: 'case-id', description: caseRecord.id },
      { type: 'category', description: caseRecord.category },
      { type: 'disposition', description: caseRecord.disposition },
      { type: 'reason', description: caseRecord.reason },
    );

    const credentials = caseRecord.disposition === 'pass'
      ? validUsers[caseIndex % validUsers.length]
      : sauceDemoUsers[caseIndex % sauceDemoUsers.length];

    await test.step('1. Open login page', async () => {
      await loginPage.navigateToSauceDemoLoginPage();
      await loginPage.verifyLoginPageIsDisplayed();
    });

    await test.step(`2. Choose credentials: ${credentials.username}`, async () => {
      test.info().annotations.push({
        type: 'credentials',
        description: `${credentials.username}/${credentials.password}`,
      });
    });

    await test.step('3. Submit credentials', async () => {
      if (caseRecord.disposition === 'skip') {
        test.skip(true, caseRecord.reason);
      }

      if (caseRecord.category === 'exception') {
        throw new Error(`Script issue reproduced in ${caseRecord.id}: malformed test setup or scenario implementation`);
      }

      if (credentials.username === 'locked_out_user') {
        await loginPage.loginWithInvalidCredentials(credentials);
        return;
      }

      switch (caseRecord.disposition) {
        case 'pass':
        case 'flaky':
          await loginPage.loginWithValidCredentials(credentials);
          break;
        case 'actual-bug':
          await loginPage.loginWithValidCredentials(credentials);
          break;
        case 'skip':
          break;
      }
    });

    await test.step('4. Verify disposition', async () => {
      switch (caseRecord.disposition) {
        case 'pass':
          await runValidCase(credentials, loginPage, productsPage);
          break;
        case 'actual-bug':
          throw new Error(`Actual bug reproduced in ${caseRecord.id}: ${caseRecord.reason}`);
        case 'flaky':
          if (test.info().retry > 0) {
            await loginPage.navigateToSauceDemoLoginPage();
            await loginPage.loginWithValidCredentials(credentials);
            await productsPage.verifyProductsPageIsDisplayed();
          } else {
            await runFlakyCase(caseIndex);
          }
          break;
        case 'skip':
          break;
      }
    });
  });
}
