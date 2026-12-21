import assert from 'node:assert/strict';
import { works, citation, bibtex } from '../src/data/works.ts';

export async function verifyPublications(page, base) {
  await page.goto(base + 'publications/');
  const input = page.locator('#pub-search');
  const type = page.locator('#pub-type');
  const year = page.locator('#pub-year');
  const visible = page.locator('.bibliography [data-work]:visible');
  const ids = () => visible.evaluateAll(entries => entries.map(entry => entry.dataset.work));
  const params = () => new URL(page.url()).searchParams;
  assert.equal(await visible.count(), works.length);

  // Combine search, author normalization and both filters, then replay the URL.
  await input.fill('441');
  await type.selectOption('Conference');
  await year.selectOption('2025');
  assert.deepEqual(await ids(), ['agu-tuning', 'agu-features']);
  assert.deepEqual(Object.fromEntries(params()), { q: '441', type: 'Conference', year: '2025' });
  await page.reload();
  assert.deepEqual(await ids(), ['agu-tuning', 'agu-features']);
  assert.equal(await input.inputValue(), '441');
  assert.equal(await type.inputValue(), 'Conference');
  assert.equal(await year.inputValue(), '2025');
  await year.selectOption('2026');
  assert.equal(await visible.count(), 0);
  assert.ok(await page.locator('#pub-empty').isVisible());
  await page.goBack();
  assert.deepEqual(await ids(), ['agu-tuning', 'agu-features']);
  await page.goForward();
  assert.equal(await visible.count(), 0);
  await page.locator('#pub-empty button').click();
  assert.equal(await visible.count(), works.length);
  assert.equal(params().size, 0);
  assert.ok(await input.evaluate(el => el === document.activeElement));

  await input.fill('Alvarez Garcia');
  assert.ok((await ids()).includes('karaj'));
  await input.fill('kabdasli');
  assert.ok((await ids()).includes('electrochemical'));
  await input.fill('water quality');
  assert.ok((await ids()).includes('nitrogen'));
  await input.fill('no-such-publication-here');
  assert.equal(await visible.count(), 0);
  await page.locator('#pub-reset').click();
  assert.equal(await page.locator('#pub-count').textContent(), `${works.length} records`);
  assert.equal(await visible.count(), works.length);
  assert.equal(params().size, 0);

  const paper = works.find(w => w.id === 'electrochemical');
  assert.ok(paper);
  const record = page.locator('#electrochemical');
  const copy = record.locator('[data-copy-citation]');
  await copy.click();
  await copy.getByText('Copied', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), citation(paper));
  const copyBib = record.locator('[data-copy-bibtex]');
  await copyBib.click();
  await copyBib.getByText('Copied', { exact: true }).waitFor();
  // Windows clipboard converts LF to CRLF.
  const copiedBib = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copiedBib.replaceAll('\r\n', '\n'), bibtex(paper));

  const file = page.waitForEvent('download');
  await record.locator('a[download]').click();
  const download = await file;
  assert.equal(download.suggestedFilename(), 'electrochemical.bib');
  const stream = await download.createReadStream();
  let content = '';
  stream.setEncoding('utf8');
  for await (const chunk of stream) content += chunk;
  assert.equal(content, bibtex(paper));
  assert.ok(content.includes('Kabdaşlı, I.'));
  assert.ok(content.includes('ACS ES\\&T Water'));
  assert.ok(content.includes('2793--2811'));
  for (const work of works) {
    const anchor = page.locator(`#${work.id} a[download]`);
    const expected = bibtex(work);
    assert.equal(await anchor.count(), expected ? 1 : 0);
    if (!expected) continue;
    const url = new URL(await anchor.getAttribute('href'), page.url());
    assert.equal(url.href, base + 'bib/' + work.id + '.bib');
    const response = await page.request.get(url.href);
    assert.equal(response.status(), 200);
    assert.equal(await response.text(), expected);
  }

  // Deny clipboard access for this document alone and test the selectable fallback.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: () => Promise.reject(new Error('Unavailable')) },
  }));
  await copy.click();
  const fallback = record.locator('[data-copy-fallback] textarea');
  await fallback.waitFor();
  assert.equal(await fallback.inputValue(), citation(paper));
  assert.ok(await fallback.evaluate(el =>
    el === document.activeElement && el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await page.keyboard.press('Escape');
  assert.ok(await fallback.isHidden());
  assert.ok(await copy.evaluate(el => el === document.activeElement));
  await copyBib.click();
  await fallback.waitFor();
  assert.equal(await fallback.inputValue(), bibtex(paper));
  await record.locator('[data-close-citation]').click();
  assert.ok(await copyBib.evaluate(el => el === document.activeElement));
  await page.reload();
}
