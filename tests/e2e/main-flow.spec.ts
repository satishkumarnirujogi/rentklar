import { expect, test } from "@playwright/test";

const MOCK_CHECK_ID = "11111111-1111-4111-8111-111111111111";

// Minimal 1x1 PNG bytes for synthetic upload tests
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("RentKlar v1 main flows", () => {
  test("landing page CTA fits above fold, EN/DE switch works, and legal pages load", async ({
    page,
  }, testInfo) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/en");
    const cta = page.getByRole("link", { name: "Check my bill" });
    await expect(cta).toBeVisible();

    if (testInfo.project.name === "mobile") {
      const box = await cta.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 999) + (box?.height ?? 0)).toBeLessThanOrEqual(812);
    }

    // Switch language EN -> DE -> EN
    await page.getByRole("button", { name: "DE", exact: true }).click();
    await expect(page).toHaveURL(/\/de$/);
    await expect(
      page.getByRole("heading", {
        name: /Stimmt Ihre Nebenkostenabrechnung\?/i,
      }),
    ).toBeVisible();

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(
      page.getByRole("heading", {
        name: /Is your Nebenkosten bill correct\?/i,
      }),
    ).toBeVisible();

    // Footer legal pages
    const legalChecks = [
      { link: "Privacy", url: /\/en\/legal\/privacy$/, heading: /Privacy Policy/i },
      { link: "Impressum", url: /\/en\/legal\/impressum$/, heading: /Impressum/i },
      { link: "Terms", url: /\/en\/legal\/terms$/, heading: /Terms of Use/i },
    ];
    for (const item of legalChecks) {
      await page.goto("/en");
      await page.getByRole("link", { name: item.link }).click();
      await expect(page).toHaveURL(item.url);
      await expect(page.getByRole("heading", { level: 1, name: item.heading })).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test("upload validation, reading transition, confirm flags, and confirm submit", async ({
    page,
  }) => {
    const mockBill = {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-05-15",
      totalCostEur: 2414,
      advancesPaidEur: 2160,
      balanceEur: 254,
      heatingType: "gas",
      heating: {
        totalEur: 980,
        consumptionSharePct: 70,
        areaSharePct: 30,
        co2InfoPresent: true,
      },
      items: [
        {
          nameDe: "Verwaltungskosten",
          nameEn: "Administration costs",
          category: "administration",
          buildingTotalEur: 1200,
          distributionKey: "area",
          keyDetail: "62 m² of 1,240 m²",
          tenantShareEur: 164,
          estimated: false,
          confidence: 0.95,
          sourcePage: 1,
        },
      ],
      fieldConfidence: {
        periodStart: 0.99,
        periodEnd: 0.99,
        billDate: 0.95,
        totalCostEur: 0.6,
        advancesPaidEur: 0.95,
        balanceEur: 0.95,
        heatingType: 0.95,
      },
    };

    await page.route("**/api/checks", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ checkId: MOCK_CHECK_ID }),
      });
    });

    await page.route(`**/api/checks/${MOCK_CHECK_ID}/extract`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          bill: mockBill,
          items: mockBill.items,
          crossCheckFlags: { mismatchedAmounts: [254], mismatchedDates: [] },
        }),
      });
    });

    let confirmPosted = false;
    await page.route(`**/api/checks/${MOCK_CHECK_ID}/confirm`, async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            check: { id: MOCK_CHECK_ID, status: "extracted", flat_size_m2: 62 },
            bill: mockBill,
            crossCheckFlags: { mismatchedAmounts: [254], mismatchedDates: [] },
            viewer: {
              pdfUrl: null,
              pageUrls: [
                "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
              ],
            },
          }),
        });
        return;
      }

      confirmPosted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          checkId: MOCK_CHECK_ID,
          findings: [],
          savingsUpToEur: 164,
        }),
      });
    });

    await page.goto("/en/check/upload");

    const analyzeBtn = page.getByRole("button", { name: "Analyze my bill" });
    await expect(analyzeBtn).toBeDisabled();

    // Still disabled with only flat size
    await page.getByLabel("Flat size (m²)").fill("62");
    await expect(analyzeBtn).toBeDisabled();

    // Enabled once file is added
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({
        name: "bill-page-1.png",
        mimeType: "image/png",
        buffer: TINY_PNG,
      });
    await expect(analyzeBtn).toBeEnabled();

    await analyzeBtn.click();

    // Moves through Reading to Confirm screen
    await expect(page).toHaveURL(new RegExp(`/en/check/${MOCK_CHECK_ID}/confirm`), {
      timeout: 15_000,
    });

    // Flagged fields show "Please check" badge
    await expect(page.getByText("Please check").first()).toBeVisible();

    const confirmBtn = page.getByRole("button", {
      name: "Looks right, show my result",
    });
    await confirmBtn.click();

    await expect(page).toHaveURL(new RegExp(`/en/check/${MOCK_CHECK_ID}/result`));
    expect(confirmPosted).toBe(true);
  });
});
