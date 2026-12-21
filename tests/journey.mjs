import assert from 'node:assert/strict';

const chapters=['top','focus','watershed','papers','about','contact'];

export async function waitForChapter(page,id){
  await page.locator('#steps a[href="#'+id+'"][aria-current="step"]').waitFor();
  // A smooth scroll can cross the chapter threshold before its controls settle.
  await page.waitForFunction(id=>{
    const section=id==='top'?document.querySelector('.intro'):document.getElementById(id);
    const rect=section?.getBoundingClientRect();
    return !document.documentElement.hasAttribute('data-astro-transition') && Math.abs(rect.top)<.51 && rect.bottom>0 &&
      document.querySelector('#steps [aria-current="step"]')?.hash==='#'+id;
  },id);
  assert.equal(await page.locator('#steps [aria-current="step"]').count(),1);
}

export async function chapter(page,id){
  await page.locator('#steps a[href="#'+id+'"]').click();
  await waitForChapter(page,id);
  if(id!=='top') assert.equal(new URL(page.url()).hash,'#'+id);
}

async function trackScene(page,reduced){
  const animated=!reduced && await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  });
  if(animated) await page.locator('#basin-view.ready canvas').waitFor({timeout:20000});
  else await page.locator('#basin-view img').waitFor();

  // Keep references across clicks and history traversals to catch full reloads
  // as well as a new renderer mounted inside the same persistent container.
  const original=await page.evaluateHandle(()=>({
    view:document.querySelector('#basin-view'),
    canvas:document.querySelector('#basin-view canvas')
  }));
  const check=async()=>{
    assert.equal(await page.locator('#basin-view').count(),1);
    assert.equal(await page.locator('#basin-view canvas').count(),animated?1:0);
    assert.ok(await original.evaluate(({view,canvas})=>
      view.isConnected && view===document.querySelector('#basin-view') &&
      canvas===view.querySelector('canvas')
    ),'Scene changed on '+page.url());
    if(!animated) assert.ok(await page.locator('#pause-flow').isHidden());
  };
  await check();
  if(animated){
    const pause=page.locator('#pause-flow');
    await pause.click();
    assert.equal(await pause.getAttribute('aria-label'),'Resume water and daylight animation');
    await pause.click();
    assert.equal(await pause.getAttribute('aria-label'),'Pause water and daylight animation');
  }
  return {check,dispose:()=>original.dispose()};
}

export async function verifyStory(page,url,reduced){
  await page.goto(url);
  await waitForChapter(page,'top');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches),reduced);
  assert.deepEqual(await page.locator('#steps a').evaluateAll(links=>links.map(link=>link.hash)),
    chapters.map(id=>'#'+id));
  const scene=await trackScene(page,reduced);

  let journeyURL=url;
  for(const id of chapters.slice(1)){
    await chapter(page,id);
    if(id==='focus' && await page.locator('.survey-points').isVisible()){
      const markers=page.locator('[data-pin]');
      for(const i of [1,3,2,0]){
        await markers.nth(i).click();
        assert.equal(await markers.nth(i).getAttribute('aria-pressed'),'true');
        const topic=page.locator('#focus .pin').nth(i);
        assert.equal(await topic.getAttribute('aria-pressed'),'true');
        const share=new URL(url);
        share.searchParams.set('project',await topic.getAttribute('data-id'));
        journeyURL=share.href;
        assert.equal(page.url(),journeyURL+'#focus');
      }
    }
    if(id==='watershed'){
      const slider=page.locator('#retention');
      const curve=page.locator('#run-curve');
      const initial=await curve.getAttribute('d');
      await slider.press('ArrowRight');
      assert.equal(await slider.inputValue(),'7');
      await page.locator('#routing-value',{hasText:'7 h time constant'}).waitFor();
      assert.notEqual(await curve.getAttribute('d'),initial);
      await slider.press('ArrowLeft');
      assert.equal(await slider.inputValue(),'6');
      await page.locator('#routing-value',{hasText:'6 h time constant'}).waitFor();
      assert.equal(await curve.getAttribute('d'),initial);
    }
  }
  await page.goBack();
  await page.waitForURL(journeyURL+'#about');
  await waitForChapter(page,'about');
  await page.goForward();
  await page.waitForURL(journeyURL+'#contact');
  await waitForChapter(page,'contact');
  for(const id of chapters.slice(0,-1).reverse()) await chapter(page,id);
  await page.locator('#steps a[href="#top"]').press('ArrowRight');
  await waitForChapter(page,'focus');
  await page.locator('#steps a[href="#focus"]').press('Home');
  await waitForChapter(page,'top');
  await scene.check();

  await chapter(page,'papers');
  const papersURL=page.url();
  for(const [route,control] of [['map/','#map-points [data-node]'],['publications/','#pub-search']]){
    await page.locator('#papers .actions a[href="'+new URL(route,url).pathname+'"]').click();
    await page.waitForURL(url+route);
    await page.locator(control).first().waitFor();
    await scene.check();
    await page.locator('html:not([data-astro-transition])').waitFor();
    await page.goBack();
    await page.waitForURL(papersURL);
    await waitForChapter(page,'papers');
    await scene.check();
  }
  await scene.dispose();

  await page.goto(url+'?project=water-quality#focus');
  await waitForChapter(page,'focus');
  await page.locator('#focus .pin[data-id="water-quality"][aria-pressed="true"]').waitFor();
  await page.locator('#theme').click();
  await page.reload();
  await waitForChapter(page,'focus');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
  await page.locator('#theme').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
}
