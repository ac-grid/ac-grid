import { readFile } from "node:fs/promises";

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

test.describe("RFC-0026 column menu after auto-size (browser)", () => {
    for (const columnId of ["firstName", "age"]) {
        test(`${columnId}: the menu button stays clickable after auto-size`, async ({ page }) => {
            await page.goto("/?rfc=0004");
            await gridReady(page);
            const header = page.locator(`.grid-header-cell[data-column-id="${columnId}"]`).first();
            const button = header.locator(".column-menu-button");
            // Check the hit target without scrolling: Playwright's click can scroll an
            // overflow-hidden header and reach a button that a user cannot see.
            const expectHittable = async () => {
                await header.hover();
                expect(await button.evaluate((el) => {
                    const box = el.getBoundingClientRect();
                    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) === el;
                })).toBe(true);
            };

            await button.click();
            await page.getByRole("menuitem", { name: "Auto-size this column" }).click();
            await domQuiet(page);
            await expectHittable();

            // Sorting adds an indicator to the header; the button must survive that too.
            await button.click();
            await page.getByRole("menuitem", { name: "Sort ascending" }).click();
            await domQuiet(page);
            await expectHittable();
            await button.click();
            await expect(page.getByRole("menuitem", { name: "Auto-size this column" })).toBeVisible();
        });
    }
});

test.describe("RFC-0026 context menu in a master-detail sub-grid (browser)", () => {
    for (const collide of [false, true]) {
        const ids = collide ? "a parent row's userId" : "its own userId";
        test(`a child row with ${ids} opens only the child menu`, async ({ page }) => {
            await page.goto("/?rfc=0021");
            await gridReady(page);
            const toggle = page.getByRole("button", { name: "Expand row details" }).first();
            const parentId = await toggle
                .locator("xpath=ancestor::*[@data-row-id][1]")
                .getAttribute("data-row-id");
            await toggle.click();
            const child = page.locator(".grid-detail-content > *");
            await expect(child.locator(".grid-body .grid-cell").first()).toBeVisible();
            if (collide) {
                await child.evaluate((grid, userId) => {
                    (grid as unknown as { data: unknown[] }).data = [{ userId, order: "Child order", total: 7 }];
                }, parentId);
                await expect(child.locator(`.grid-cell[data-row-id="${parentId}"]`).first()).toBeVisible();
            }
            await domQuiet(page);

            await child.locator('.grid-body .grid-cell[data-column-id="order"]').first().click({ button: "right" });
            await expect(page.locator("ac-grid-menu")).toHaveCount(1);

            const download = page.waitForEvent("download");
            await page.getByRole("menuitem", { name: "Export CSV" }).click();
            const csv = await readFile(await (await download).path(), "utf8");
            expect(csv).toContain("Order");
            expect(csv).toContain("Total");
            expect(csv).not.toContain("First Name");
            if (collide) expect(csv).toContain("Child order");
        });
    }
});
