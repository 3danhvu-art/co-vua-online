import { expect, test, type Page } from '@playwright/test';

const posterPath='/art/guide/reinforce-v1-poster.png';
const gifPath='/art/guide/reinforce-v1.gif';
const recruit='[data-guide-entry="card:reinforce"]';
const quake='[data-guide-entry="weather:quake"]';

async function guide(page:Page, locale='vi', mode='full') {
  await page.setViewportSize({width:360,height:740});
  await page.addInitScript(value=>localStorage.setItem('wc-locale',value),locale);
  const requests:string[]=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(path.startsWith('/art/guide/'))requests.push(path);
  });
  await page.goto(mode==='full'?'/guide?view=full':'/guide');
  return requests;
}

test('Guide GIF only loads on Play and preserves keyboard focus @pr-smoke', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const requests=await guide(page,'vi','simple');
  const trigger=page.locator(recruit);
  await expect(trigger).toBeVisible();
  expect(requests).toEqual([]);
  await trigger.click();
  const dialog=page.getByRole('dialog');
  const close=dialog.getByRole('button',{name:'Đóng'});
  const play=dialog.getByRole('button',{name:'Phát GIF'});
  const stop=dialog.getByRole('button',{name:'Dừng GIF'});
  await expect(dialog.locator('.wcgd-media-asset img')).toHaveJSProperty('naturalWidth',576);
  await expect(dialog.locator('.wcgd-media-asset img')).toHaveAttribute('src',posterPath);
  await expect(dialog).toContainText('Hậu 5 lượt');
  expect(requests).toEqual([posterPath]);
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(play).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(play).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(stop).toBeFocused();
  await expect(dialog.locator('.wcgd-media-asset img')).toHaveJSProperty('naturalWidth',576);
  await expect(dialog.locator('.wcgd-media-asset img')).toHaveAttribute('src',gifPath);
  expect(requests).toEqual([posterPath,gifPath]);
  await page.keyboard.press('Enter');
  await expect(play).toBeFocused();
  await expect(dialog.locator('.wcgd-media-asset img')).toHaveAttribute('src',posterPath);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

for(const failure of ['GIF','poster','both'] as const){
  test(`Guide recovers after ${failure} failure without hiding the healthy illustration`,async({page})=>{
    let rejectGif=failure!=='poster';
    let rejectPoster=failure!=='GIF';
    await page.route('**/art/guide/reinforce-v1.gif*',async route=>{
      if(rejectGif){rejectGif=false;return route.fulfill({status:404,body:'Missing GIF'});}
      return route.continue();
    });
    await page.route('**/art/guide/reinforce-v1-poster.png',async route=>{
      // The static Workers deployment may return SPA HTML with HTTP 200.
      if(rejectPoster){rejectPoster=false;return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Not a media file</title>'});}
      return route.continue();
    });
    await guide(page);
    const trigger=page.locator(recruit);
    await trigger.click();
    const dialog=page.getByRole('dialog');
    const mediaKind=dialog.locator('.wcgd-media-head b');
    const mediaImage=dialog.locator('.wcgd-media-asset>img');
    const play=dialog.getByRole('button',{name:'Phát GIF'});
    const retry=dialog.getByRole('button',{name:'Thử lại GIF'});
    const stop=dialog.getByRole('button',{name:'Dừng GIF'});
    if(failure==='GIF'){
      await expect(mediaImage).toHaveJSProperty('naturalWidth',576);
      await expect(mediaKind).toHaveText('Ảnh tĩnh');
    }else{
      await expect(dialog.locator('.wcgd-plate')).toBeVisible();
      await expect(mediaKind).toHaveText('Biểu tượng');
    }
    await play.focus();
    await page.keyboard.press('Enter');
    if(failure!=='poster'){
      await expect(dialog.getByRole('status')).toHaveText('Không tải được GIF.');
      await expect(retry).toBeFocused();
      if(failure==='GIF'){
        await expect(mediaImage).toHaveJSProperty('naturalWidth',576);
        await expect(mediaImage).toHaveAttribute('src',posterPath);
      }else {
        await expect(dialog.locator('.wcgd-plate')).toBeVisible();
        await expect(mediaKind).toHaveText('Biểu tượng');
      }
      await page.keyboard.press('Enter');
      await expect(mediaImage).toHaveAttribute('src',gifPath+'?guideRetry=1');
    }
    await expect(mediaImage).toHaveJSProperty('naturalWidth',576);
    await expect(stop).toBeFocused();
    await expect(mediaKind).toHaveText('GIF');
    await page.keyboard.press('Enter');
    await expect(play).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(play).toBeVisible();
    await expect(mediaImage).toHaveAttribute('src',posterPath);
    await expect(mediaImage).toHaveJSProperty('naturalWidth',576);
    await page.keyboard.press('Escape');
    await page.locator(quake).click();
    await expect(play).toBeVisible();
    await expect(mediaImage).toHaveAttribute('src','/art/guide/quake-v1-poster.png');
  });
}

test('Non-Vietnamese Guide uses localized icon and never loads Vietnamese media',async({page})=>{
  const requests=await guide(page,'en-US');
  await page.locator(recruit).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog).toContainText('queen 5 turns');
  await expect(dialog.locator('.wcgd-media-head b')).toHaveText('Icon');
  await expect(dialog.getByRole('button',{name:'Play GIF'})).toHaveCount(0);
  expect(requests).toEqual([]);
});

const lavaFrame='[data-guide-entry="info:lava-frame-v5"]';
const lavaPoster='/art/guide/lava-frame-v5-poster.png';
const lavaGif='/art/guide/lava-frame-v5.gif';

for(const mode of ['simple','full']) {
  test(`Dung Nham frame has a separate on-demand preview in ${mode} Guide`,async({page})=>{
    const requests=await guide(page,'vi',mode);
    const button=page.locator(lavaFrame);
    await expect(button).toBeVisible();
    await expect(page.locator('[data-guide-entry="weather:rock"]')).toHaveCount(1);
    await expect(page.locator('[data-guide-entry^="weather:"]')).toHaveCount(6);
    expect(requests).toEqual([]);
    await button.click();
    const dialog=page.getByRole('dialog');
    await expect(dialog.getByRole('heading',{name:'Hiệu ứng khung Dung Nham'})).toBeVisible();
    const picture=dialog.locator('.wcgd-media-asset img');
    await expect(picture).toHaveJSProperty('naturalWidth',396);
    await expect(picture).toHaveAttribute('src',lavaPoster);
    expect(requests).toEqual([lavaPoster]);
    await dialog.getByRole('button',{name:'Phát GIF'}).click();
    await expect(picture).toHaveJSProperty('naturalHeight',462);
    await expect(picture).toHaveAttribute('src',lavaGif);
    expect(requests).toEqual([lavaPoster,lavaGif]);
    const box=await dialog.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x??0)+(box?.width??0)).toBeLessThanOrEqual(360);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  });
}

test('Dung Nham preview retries GIF while retaining its poster',async({page})=>{
  let first=true;
  await page.route('**/art/guide/lava-frame-v5.gif*',async route=>{
    if(first){first=false;return route.fulfill({status:404,body:'Missing GIF'});}
    return route.continue();
  });
  await guide(page);
  await page.locator(lavaFrame).click();
  const dialog=page.getByRole('dialog');
  const picture=dialog.locator('.wcgd-media-asset img');
  await expect(picture).toHaveAttribute('src',lavaPoster);
  await dialog.getByRole('button',{name:'Phát GIF'}).click();
  await expect(dialog.getByRole('status')).toHaveText('Không tải được GIF.');
  await expect(picture).toHaveAttribute('src',lavaPoster);
  await dialog.getByRole('button',{name:'Thử lại GIF'}).click();
  await expect(picture).toHaveAttribute('src',lavaGif+'?guideRetry=1');
  await expect(picture).toHaveJSProperty('naturalWidth',396);
});

test('Dung Nham preview does not add Vietnamese-only copy in English Guide', async({page})=>{
  const requests=await guide(page,'en-US');
  await expect(page.locator(lavaFrame)).toHaveCount(0);
  await expect(page.locator('[data-guide-entry="weather:rock"]')).toBeVisible();
  expect(requests).toEqual([]);
});
