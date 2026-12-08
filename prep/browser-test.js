const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || './browser-test/node_modules/playwright-core');
const path = require('path');
const fs = require('fs');

const project = path.resolve(__dirname, '..');
const html = `file:///${path.join(project, 'index.html').replace(/\\/g, '/')}`;
const screenshots = path.join(project, 'screenshots');
fs.mkdirSync(screenshots, { recursive: true });

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.25 });
  await page.context().setOffline(true);
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
  await page.goto(html, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#viewerLoading').classList.contains('hidden'), { timeout: 30000 });
  const layout = await page.evaluate(() => ({
    sidebarBottom: document.querySelector('.sidebar').getBoundingClientRect().bottom,
    inspectorBottom: document.querySelector('.inspector').getBoundingClientRect().bottom,
    footerTop: document.querySelector('.footer').getBoundingClientRect().top,
  }));
  if (layout.sidebarBottom > layout.footerTop || layout.inspectorBottom > layout.footerTop) throw new Error(`Panel/footer overlap: ${JSON.stringify(layout)}`);
  const hasCanvas = await page.locator('#viewer canvas').count();
  const initial = await page.evaluate(() => ({ id: state.id, atoms: currentModel.selectedAtoms({}).length, contacts: DATA[state.id].contacts.length }));
  if (!hasCanvas || initial.atoms < 1500 || initial.contacts !== 26) throw new Error(`Initial render failed: ${JSON.stringify({ hasCanvas, initial })}`);
  await page.screenshot({ path: path.join(screenshots, '01_gfp_overview.png'), fullPage: true });
  await page.locator('#structureList [data-structure="1EMA"]').hover();
  const hoverNote = await page.locator('#contextHintText').textContent();
  if (!hoverNote.includes('CRO chromophore') || !await page.locator('#pointerHalo').evaluate(el => el.classList.contains('visible')) || !await page.locator('#controlTooltip').evaluate(el => el.classList.contains('visible') && el.textContent.includes('CRO chromophore'))) throw new Error('Structure hover guidance failed');
  const tooltipBounds = await page.locator('#controlTooltip').boundingBox();
  if (!tooltipBounds || tooltipBounds.x < 0 || tooltipBounds.y < 0 || tooltipBounds.x + tooltipBounds.width > 1440 || tooltipBounds.y + tooltipBounds.height > 900) throw new Error('Hover guidance is outside viewport');
  await page.locator('h1').hover();
  if (!await page.locator('#contextHintText').textContent().then(t => t.startsWith('Hover over')) || await page.locator('#pointerHalo').evaluate(el => el.classList.contains('visible')) || await page.locator('#controlTooltip').evaluate(el => el.classList.contains('visible'))) throw new Error('Hover hint did not reset');
  await page.locator('#structureList [data-structure="1EMA"]').focus();
  if (!await page.locator('#contextHintText').textContent().then(t => t.includes('CRO chromophore'))) throw new Error('Keyboard focus guidance failed');
  for (const width of [700, 780, 781]) {
    await page.setViewportSize({ width, height: 900 });
    await page.mouse.move(0, 0);
    await page.locator('#structureList [data-structure="1EMA"]').hover();
    const guidance = await page.evaluate(() => ({
      note: document.querySelector('#contextHintText').textContent,
      tooltip: document.querySelector('#controlTooltip').classList.contains('visible'),
      tooltipDisplay: getComputedStyle(document.querySelector('#controlTooltip')).display,
      halo: document.querySelector('#pointerHalo').classList.contains('visible'),
    }));
    const shown = width > 780;
    if (!guidance.note.includes('CRO chromophore') || guidance.tooltip !== shown || guidance.halo !== shown || (shown && guidance.tooltipDisplay === 'none') || (!shown && guidance.tooltipDisplay !== 'none')) {
      throw new Error(`Hover breakpoint mismatch at ${width}px: ${JSON.stringify(guidance)}`);
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.mouse.move(0, 0);
  const pngUri = await page.evaluate(() => viewer.pngURI());
  if (!pngUri.startsWith('data:image/png;base64,') || pngUri.length < 1000) throw new Error('PNG export is invalid');

  await page.locator('#structureList [data-structure="1M17"]').click();
  await page.waitForFunction(() => state.id === '1M17' && document.querySelector('#viewerLoading').classList.contains('hidden'));
  await page.locator('#residueList .residue-item').first().click();
  const selected = await page.evaluate(() => state.selected && `${state.selected.resn} ${state.selected.resi}`);
  if (!selected) throw new Error('Residue selection failed');
  await page.mouse.move(0, 0);
  await page.screenshot({ path: path.join(screenshots, '02_egfr_contact.png'), fullPage: true });

  await page.locator('#structureList [data-structure="1BRS"]').click();
  await page.waitForFunction(() => state.id === '1BRS' && document.querySelector('#viewerLoading').classList.contains('hidden'));
  await page.locator('#proteinStyles [data-style="surface"]').click();
  await page.locator('#targetStyles [data-style="stick"]').click();
  await page.locator('[data-filter="D"]').click();
  const result = await page.evaluate(() => ({ id: state.id, atoms: currentModel.selectedAtoms({}).length, contacts: DATA[state.id].contacts.length, filtered: filteredContacts().length, proteinStyle: state.proteinStyle, targetStyle: state.targetStyle }));
  if (result.atoms < 1500 || result.contacts !== 41 || result.filtered < 10 || result.proteinStyle !== 'surface' || result.targetStyle !== 'stick') throw new Error(`Interface test failed: ${JSON.stringify(result)}`);


  await page.locator('#highlightToggle').click();
  if (await page.locator('#highlightToggle').getAttribute('aria-checked') !== 'false') throw new Error('Contact toggle failed');
  await page.locator('#contactSearch').fill('TYR');
  const searchCount = await page.locator('#residueList .residue-item').count();
  if (!searchCount) throw new Error('Residue search failed');

  for (const width of [781, 820]) {
    await page.setViewportSize({ width, height: 900 });
    const tablet = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, stageHeight: document.querySelector('.stage').getBoundingClientRect().height, footerTop: document.querySelector('.footer').getBoundingClientRect().top, inspectorBottom: document.querySelector('.inspector').getBoundingClientRect().bottom }));
    if (tablet.width > width + 2 || tablet.stageHeight > 750 || tablet.inspectorBottom > tablet.footerTop + 1) throw new Error(`Tablet layout failed at ${width}px: ${JSON.stringify(tablet)}`);
  }

  const mobile = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await mobile.context().setOffline(true);
  mobile.on('pageerror', error => errors.push(`mobile: ${error.message}`));
  await mobile.goto(html, { waitUntil: 'load' });
  await mobile.waitForFunction(() => document.querySelector('#viewerLoading').classList.contains('hidden'), { timeout: 30000 });
  await mobile.locator('.mobile-structure-switch [data-structure="1BRS"]').click();
  if (await mobile.locator('.mobile-structure-switch [data-structure="1BRS"]').getAttribute('aria-pressed') !== 'true') throw new Error('Mobile switch state failed');
  await mobile.waitForFunction(() => state.id === '1BRS' && document.querySelector('#viewerLoading').classList.contains('hidden'));
  // Cartoon is available for 1BRS chain D, but not for the GFP/EGFR small-molecule targets.
  for (const ligandId of ["1EMA", "1M17"]) {
    await mobile.locator('#targetStyles [data-style="cartoon"]').click();
    await mobile.locator(`.mobile-structure-switch [data-structure="${ligandId}"]`).click();
    await mobile.waitForFunction(id => state.id === id && document.querySelector('#viewerLoading').classList.contains('hidden'), ligandId);
    const targetView = await mobile.evaluate(id => {
      const targetAtoms = currentModel.selectedAtoms({ chain: 'A', resn: DATA[id].target.resn });
      return { style: state.targetStyle, active: document.querySelector('#targetStyles .style-btn.active')?.dataset.style, atoms: targetAtoms.length, visible: targetAtoms.some(atom => Boolean(atom.style?.sphere)) };
    }, ligandId);
    if (targetView.style !== 'ball' || targetView.active !== 'ball' || !targetView.atoms || !targetView.visible) throw new Error(`Target disappeared after 1BRS Cartoon -> ${ligandId}: ${JSON.stringify(targetView)}`);
    await mobile.locator('.mobile-structure-switch [data-structure="1BRS"]').click();
    await mobile.waitForFunction(() => state.id === '1BRS' && document.querySelector('#viewerLoading').classList.contains('hidden'));
  }
  await mobile.locator('#residueList .residue-item').first().click();
  const mobileResult = [];
  for (const width of [320, 360, 390, 430, 600, 768]) {
    await mobile.setViewportSize({ width, height: 780 });
    const layout = await mobile.evaluate(() => {
      const sidebar = document.querySelector('.sidebar').getBoundingClientRect();
      const inspector = document.querySelector('.inspector').getBoundingClientRect();
      const footer = document.querySelector('.footer').getBoundingClientRect();
      const detail = document.querySelector('#detailCard').getBoundingClientRect();
      const controls = [...document.querySelectorAll('.structure-card, .style-btn')];
      const switcher = document.querySelector('.mobile-structure-switch');
      const stage = document.querySelector('.stage').getBoundingClientRect();
      const switcherRect = switcher.getBoundingClientRect();
      return {
        viewport: window.innerWidth,
        width: document.documentElement.scrollWidth,
        overflows: [...document.body.querySelectorAll("*")].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== "absolute"; }).slice(0, 12).map(el => `${el.tagName}.${el.className}: ${Math.round(el.getBoundingClientRect().right)}`),
        canvas: document.querySelectorAll('#viewer canvas').length,
        switcherPosition: getComputedStyle(switcher).position,
        switcherBottom: switcherRect.bottom,
        stageTop: stage.top,
        haloVisible: getComputedStyle(document.querySelector('#pointerHalo')).display !== 'none',
        outsideSidebar: controls.filter(el => {
          const r = el.getBoundingClientRect();
          return r.left < sidebar.left + 1 || r.right > sidebar.right - 1;
        }).map(el => el.textContent.trim()),
        detailBottom: detail.bottom,
        inspectorBottom: inspector.bottom,
        footerTop: footer.top,
      };
    });
    if (layout.width > layout.viewport + 2 || !layout.canvas || layout.outsideSidebar.length || layout.switcherPosition !== 'static' || layout.haloVisible || layout.switcherBottom > layout.stageTop ||
        layout.detailBottom > layout.inspectorBottom - 1 || layout.inspectorBottom > layout.footerTop) {
      throw new Error(`Mobile layout failed: ${JSON.stringify(layout)}`);
    }
    mobileResult.push(layout);
  }
  await mobile.setViewportSize({ width: 390, height: 780 });
  await mobile.evaluate(() => window.scrollTo(0, 0));
  await mobile.screenshot({ path: path.join(screenshots, '03_mobile_layout.png'), fullPage: true });
await mobile.close();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedMotion = await page.evaluate(() => ({ animation: getComputedStyle(document.querySelector('.heading-row')).animationName, halo: getComputedStyle(document.querySelector('#pointerHalo')).display }));
  if (reducedMotion.animation !== 'none' || reducedMotion.halo !== 'none') throw new Error(`Reduced motion preference ignored: ${JSON.stringify(reducedMotion)}`);

  const remote = requests.filter(url => /^(https?:)?\/\//i.test(url));
  console.log(JSON.stringify({ initial, selected, result, layout, searchCount, mobileResult, hasCanvas, pngExport: pngUri.length, remote, errors, screenshots: fs.readdirSync(screenshots) }, null, 2));
  await browser.close();
  if (remote.length || errors.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });







