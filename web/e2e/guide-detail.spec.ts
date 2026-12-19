import { test, expect } from '@playwright/test';

for (const view of ['simple','full']) for (const width of [360, 1080]) {
  test(`Guide detail popup: ${view} at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:740});
    await page.addInitScript(()=>localStorage.setItem('wc-locale','vi'));
    await page.goto(view==='simple'?'/guide':'/guide?view=full');
    const entries=page.locator('[data-guide-entry]');
    for (const [kind,count] of [['ability',11],['card',11],['weather',6]] as const)
      await expect(page.locator(`[data-guide-entry^="${kind}:"]`)).toHaveCount(count);
    const dialog=page.getByRole('dialog');
    for(const trigger of await entries.all()){
      await trigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading')).not.toBeEmpty();
      const box=(await dialog.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width);
      const close=dialog.getByRole('button',{name:'Đóng'});
      await expect(close).toBeFocused();
      await page.keyboard.press('Tab');
      const play=dialog.getByRole('button',{name:'Phát GIF'});
      if(await play.count()){
        await expect(play).toBeFocused();
        await page.keyboard.press('Tab');
      }
      await expect(close).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }
  });
}
