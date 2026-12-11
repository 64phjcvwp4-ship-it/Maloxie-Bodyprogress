import { expect, test } from '@playwright/test';

test.describe('Maloxie visual regression & PWA checks across iPad and phone viewports', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (!localStorage.getItem('maloxie_reduce_effects_v1')) {
          localStorage.setItem('maloxie_reduce_effects_v1', 'true');
        }
        if (!localStorage.getItem('maloxie_language_v1')) {
          localStorage.setItem('maloxie_language_v1', 'en');
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    });
  });

  test('renders PWA manifest, Midnight Blue theme metadata, and brand app icons', async ({
    page,
    request,
  }) => {
    await page.goto('/');

    const themeMeta = page.locator('meta[name="theme-color"]');
    await expect(themeMeta).toHaveAttribute('content', '#050b18');

    const appleIcon = page.locator('link[rel="apple-touch-icon"]');
    await expect(appleIcon).toHaveAttribute('href', '/apple-touch-icon.png');

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.theme_color).toBe('#050b18');
    expect(manifest.background_color).toBe('#050b18');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.ok(), `Icon ${icon.src} should load cleanly`).toBe(true);
    }
  });

  test('renders Sign-In screen cleanly with no overflow or overlapping controls', async ({
    page,
  }, testInfo) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Maloxie', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();

    // Wait for animations/fonts to settle before measuring layout & taking visual baseline
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);

    const layoutCheck = await page.evaluate(() => {
      const vw = window.innerWidth;
      const overflowX = document.documentElement.scrollWidth - vw;
      const controls = Array.from(
        document.querySelectorAll('button, a, select, input')
      ).filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });

      const outOfBounds = controls
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
            left: rect.left,
            right: rect.right,
          };
        })
        .filter((item) => item.left < -1 || item.right > vw + 1);

      return { overflowX, outOfBounds };
    });

    expect(layoutCheck.overflowX).toBeLessThanOrEqual(0);
    expect(layoutCheck.outOfBounds).toEqual([]);

    await expect(page).toHaveScreenshot(`signin-en-${testInfo.project.name}.png`, {
      fullPage: true,
    });
  });

  test('switches cleanly across all 6 languages and persists preference', async ({
    page,
  }, testInfo) => {
    await page.goto('/');

    const select = page.locator('#signin-language-select');
    await expect(select).toBeVisible();

    const expectedByLang: Array<[string, RegExp]> = [
      ['fr', /Continuer avec Google/i],
      ['es', /Continuar con Google/i],
      ['it', /Continua con Google/i],
      ['pt', /Continuar com Google/i],
      ['ja', /Google で続行/i],
    ];

    for (const [code, ctaPattern] of expectedByLang) {
      await select.selectOption(code);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page.getByRole('button', { name: ctaPattern })).toBeVisible();
    }

    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);

    // Visual regression snapshot in Japanese on phone/iPad viewports to check wrapping & CJK glyphs
    await expect(page).toHaveScreenshot(`signin-ja-${testInfo.project.name}.png`, {
      fullPage: true,
    });

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('button', { name: /Google で続行/i })).toBeVisible();
  });

  test('opens Support Modal for maloxieforge@gmail.com without clipping on small screens', async ({
    page,
  }, testInfo) => {
    await page.goto('/');

    const supportBtn = page.getByRole('button', { name: /Report Issue/i });
    await supportBtn.click();

    await expect(page.getByText('maloxieforge@gmail.com').first()).toBeVisible();
    const emailLink = page.locator('a[href^="mailto:maloxieforge@gmail.com"]');
    await expect(emailLink).toBeVisible();

    const modalBounds = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const link = document.querySelector('a[href^="mailto:maloxieforge@gmail.com"]');
      const rect = link?.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth - vw,
        visibleInViewport: rect
          ? rect.left >= 0 && rect.right <= vw && rect.top >= 0 && rect.bottom <= vh
          : false,
      };
    });

    expect(modalBounds.overflowX).toBeLessThanOrEqual(0);
    expect(modalBounds.visibleInViewport).toBe(true);

    await page.waitForTimeout(250);
    await expect(page).toHaveScreenshot(`support-modal-${testInfo.project.name}.png`, {
      fullPage: false,
    });

    await page.getByRole('button', { name: /^Close$/i }).last().click();
    await expect(emailLink).toHaveCount(0);
  });
});
