import { expect, test } from "@playwright/test";

import { domQuiet, gridReady } from "./helpers";

test.describe("RFC-0026 context and column menus (browser)", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/?rfc=0008");
        await gridReady(page);
    });

    test("right-click opens the portaled row menu, and Escape restores focus to the cell", async ({ page }) => {
        const cell = page.locator('.grid-body .grid-cell[data-column-id="firstName"]').first();
        await cell.click({ button: "right" });
        const menu = page.locator("body > ac-grid-menu").getByRole("menu");
        await expect(menu).toBeInViewport();
        await expect(menu.getByRole("menuitem", { name: "Export CSV" })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.locator("ac-grid-menu")).toHaveCount(0);
        await expect(cell).toBeFocused();
    });

    test("column chooser hides and restores a column from the keyboard", async ({ page }) => {
        const headers = page.locator('.grid-header [role="columnheader"]:not([data-column-id="selection"])');
        const count = await headers.count();
        const trigger = headers.first().locator(".column-menu-button");
        const columnId = await headers.first().getAttribute("data-column-id");
        const other = headers.nth(1).locator(".column-menu-button");

        await other.focus();
        await page.keyboard.press("Enter");
        await page.getByRole("menuitem", { name: "Choose columns" }).focus();
        await page.keyboard.press("ArrowRight");
        const first = page.locator(`ac-grid-menu [role="menuitemcheckbox"][data-menu-id="${columnId}"]`);
        await expect(first).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(headers).toHaveCount(count - 1);
        await domQuiet(page);
        await page.keyboard.press("Enter");
        await expect(headers).toHaveCount(count);
        await page.keyboard.press("Escape");
        await expect(other).toBeFocused();
        await expect(trigger).toBeVisible();
    });

    test("column menu sorts from the header button", async ({ page }) => {
        const header = page.locator('.grid-header-cell[data-column-id="firstName"]');
        await header.locator(".column-menu-button").click();
        await page.getByRole("menuitem", { name: "Sort ascending" }).click();
        await expect(header).toHaveAttribute("aria-sort", "ascending");
    });
});
