// Ed.9 (16 e 17/01/2027; antecipada de volta em 14/12, depois de ter ido para 23 e 24/01): datas, edição e grupo em todas as páginas da edição.
import { expect, test } from '@playwright/test';

const MARCAS_ED8 = [
  /2026-10-17/, /2026-10-18/, /outubro/i, /\b17 e 18\b/, /wpdp08/i, /\bed8\b/i, /\bEd\. ?8(?!\d)/,
  /\b8ª edição/i, /IGTAhvFF5wAHjnnAu2fw3l/,
  // data do adiamento (23 e 24/01), desfeito em 14/12
  /\b23 e 24\b/, /2027-01-2[34]T/, /\b2[34]\/01\b/,
];
const PAGINAS = ['/', '/confirmado/', '/confirmado-aulas/', '/credenciamento/', '/llms.txt'];
const GRUPO_PENDENTE = 'A_DEFINIR_GRUPO_ED9';

test.beforeEach(async ({ page }) => {
  await page.route('https://gtm.rodrigorosar.com.br/**', (r) => r.abort());
});

for (const caminho of PAGINAS) {
  test(`${caminho} não tem nada da Ed.8`, async ({ request }) => {
    const texto = await (await request.get(caminho)).text();
    const achadas = MARCAS_ED8.filter((m) => m.test(texto)).map(String);
    expect(achadas).toEqual([]);
  });
}

test('JSON-LD do curso aponta para a 9ª edição, 16 e 17/01/2027', async ({ request }) => {
  const html = await (await request.get('/')).text();
  const blocos = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const curso = blocos.find((b) => b['@type'] === 'Course');
  expect(curso.hasCourseInstance.name).toBe('Workshop PDP + IA · 9ª edição');
  expect(curso.hasCourseInstance.startDate).toBe('2027-01-16T09:00:00-03:00');
  expect(curso.hasCourseInstance.endDate).toBe('2027-01-17T17:00:00-03:00');
});

test('selo da home mostra 16 e 17 de janeiro', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('16 e 17 de janeiro');
});

const FAIXA = [
  { quando: '2027-01-10T12:00:00-03:00', visivel: false, texto: null },
  { quando: '2027-01-13T12:00:00-03:00', visivel: true, texto: /últimos dias/i },
  { quando: '2027-01-15T12:00:00-03:00', visivel: true, texto: /encerram hoje/i },
  { quando: '2027-01-16T00:01:00-03:00', visivel: false, texto: null },
];

for (const { quando, visivel, texto } of FAIXA) {
  test(`faixa de urgência em ${quando}: ${visivel ? 'aparece' : 'some'}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(quando));
    await page.goto('/');
    const faixa = page.locator('#urg-bar');
    if (!visivel) {
      await expect(faixa).toBeHidden();
      return;
    }
    await expect(faixa).toBeVisible();
    await expect(faixa).toContainText(texto);
  });
}

test('páginas não têm o marcador de grupo pendente sem aviso', async ({ request }) => {
  // Enquanto o grupo da Ed.9 não existe, o marcador fica só nas páginas de confirmação.
  for (const caminho of ['/', '/credenciamento/', '/llms.txt']) {
    expect(await (await request.get(caminho)).text()).not.toContain(GRUPO_PENDENTE);
  }
});

const GRUPO_ED9 = 'https://chat.whatsapp.com/LPAE67vHNvF3yVI8mwU6Mt';

test('confirmação leva ao grupo de WhatsApp da Ed.9', async ({ request }) => {
  for (const caminho of ['/confirmado/', '/confirmado-aulas/']) {
    const html = await (await request.get(caminho)).text();
    expect(html).not.toContain(GRUPO_PENDENTE);
    expect(html).toContain(`href="${GRUPO_ED9}"`);
  }
});

test('botões de compra no Lote Promo e barra de ingressos em 80%', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html.match(/Garantir ingresso · Lote Promo/g) ?? []).toHaveLength(3);
  expect(html).not.toMatch(/Lote \d/);
  expect(html).toMatch(/<div style="width:80%;height:100%;border-radius:999px;background:linear-gradient\(90deg,#991B1B,#EF4444\)">/);
});

test('prova social: 2.170 avaliações, média 4.9 das 8 edições (NPS da Ed.8 incluído)', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('4.9 · 2.170 avaliações');
  expect(html).toContain('data-count-to="2170"');
  expect(html).toContain('Média das 8 edições');
  expect(html).not.toMatch(/1\.?977/);
});

test('prova social: +3.092 depoimentos (224 da Ed.8 incluídos)', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('+<span data-count-to="3092">0</span>');
  expect(html).not.toContain('data-count-to="2868"');
});
