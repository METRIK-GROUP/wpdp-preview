// Padrão AI-ready: o FAQ visível também existe como FAQPage no JSON-LD, com as mesmas perguntas.
import { expect, test } from '@playwright/test';

test('FAQPage no JSON-LD com as mesmas perguntas do FAQ da página', async ({ page }) => {
  await page.route('https://gtm.rodrigorosar.com.br/**', (r) => r.abort());
  await page.goto('/');
  const blocos = await page.locator('script[type="application/ld+json"]').allTextContents();
  const faq = blocos.map((b) => JSON.parse(b)).find((b) => b['@type'] === 'FAQPage');
  expect(faq).toBeTruthy();
  const noJsonLd = faq.mainEntity.map((q) => q.name);
  const naTela = (await page.locator('button[data-acc] > span').allTextContents()).map((t) => t.trim());
  expect(noJsonLd).toEqual(naTela);
  for (const q of faq.mainEntity) expect(q.acceptedAnswer.text.length).toBeGreaterThan(20);
});
