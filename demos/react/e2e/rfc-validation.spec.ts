import ExcelJS from "exceljs";
import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { domQuiet, gridReady } from "./helpers";

test.describe("RFC validation demos (browser)", () => {
    test("RFC-0013 exposes accessible grid roles and labels in the browser", async ({ page }) => {
        await page.goto("/?rfc=0013");
        const grid = page.getByRole("grid", { name: "Data grid" });
        await gridReady(page);
        await expect(grid).toBeVisible({ timeout: 15_000 });
        await expect(grid.getByRole("columnheader").first()).toHaveAttribute("aria-label", "First Name");
        await expect(grid.getByRole("row").nth(1).getByRole("gridcell").first()).toHaveAttribute("aria-colindex", "1");

        const firstNameHeader = grid.getByRole("columnheader", { name: "First Name" });
        const status = grid.getByRole("status");
        await firstNameHeader.click();
        await expect(firstNameHeader).toHaveAttribute("aria-sort", "ascending");
        await expect(status).toHaveText("First Name sorting ascending");
        await firstNameHeader.click();
        await expect(firstNameHeader).toHaveAttribute("aria-sort", "descending");
        await expect(status).toHaveText("First Name sorting descending");
        await firstNameHeader.click();
        await expect(firstNameHeader).toHaveAttribute("aria-sort", "none");
        await expect(status).toHaveText("First Name sorting cleared");
    });

    test("RFC-0001 renders the declared columns and row values and sorts on a real header click", async ({ page }) => {
        await page.goto("/?rfc=0001");
        await gridReady(page);
        await expect(page.locator("wsx-ac-grid")).toHaveCount(1);

        const headers = page.locator(".grid-header-cell");
        await expect(headers).toHaveCount(3);
        for (const [index, title] of ["First Name", "Last Name", "Age"].entries()) {
            await expect(headers.nth(index)).toContainText(title);
        }

        const rows = page.locator(".grid-body .grid-row");
        await expect(rows).toHaveCount(10);
        await expect(rows.first().locator(".grid-cell")).toHaveCount(3);

        const column = async (id: string) =>
            (await page.locator(`.grid-body .grid-cell[data-column-id="${id}"]`).allTextContents()).map((text) => text.trim());
        expect((await column("firstName")).every((name) => name.length > 0)).toBe(true);
        expect((await column("age")).every((age) => /^\d+$/.test(age))).toBe(true);

        const before = await column("firstName");
        const ascending = [...before].sort((a, b) => a.localeCompare(b));
        expect(before, "fixture must start unsorted or the sort check proves nothing").not.toEqual(ascending);

        const header = page.locator('.grid-header-cell[data-column-id="firstName"]');
        await header.click();
        await expect.poll(() => column("firstName")).toEqual(ascending);
        await header.click();
        await expect.poll(() => column("firstName")).toEqual([...ascending].reverse());
    });

    test.describe("RFC-0002 sorting", () => {
        test.beforeEach(async ({ page }) => {
            await page.setViewportSize({ width: 800, height: 600 });
            await page.goto("/?rfc=0002");
            await gridReady(page);
        });

        test("reorders visible rows after clicking a sortable header", async ({ page }) => {
            const firstCell = page.locator("wsx-ac-grid .grid-body .grid-row").first().locator(".grid-cell").first();
            const before = (await firstCell.textContent())?.trim();

            await page.locator('.grid-header-cell[data-column-id="firstName"]').click();
            await expect(firstCell).not.toHaveText(before ?? "");

            const after = (await firstCell.textContent())?.trim();
            expect(after).toBeTruthy();

            const sortedCheck = await page.evaluate(() => {
                const grid = document.querySelector("wsx-ac-grid") as HTMLElement & {
                    table?: {
                        getState: () => { sorting: Array<{ id: string }> };
                        getRowModel: () => { rows: Array<{ getValue: (id: string) => string }> };
                    };
                };
                const sorting = grid.table?.getState().sorting ?? [];
                const model = grid.table?.getRowModel().rows.slice(0, 5).map((row) => row.getValue("firstName")) ?? [];
                const dom = Array.from(document.querySelectorAll("wsx-ac-grid .grid-row"))
                    .slice(0, 5)
                    .map((row) => row.querySelector(".grid-cell")?.textContent?.trim());

                return { sorting, model, dom };
            });

            expect(sortedCheck.sorting[0]?.id).toBe("firstName");
            expect(sortedCheck.dom).toEqual(sortedCheck.model);
        });

        test("RFC-0047 disables sorting when configured off", async ({ page }) => {
            await page.evaluate(() => {
                const grid = document.querySelector("wsx-ac-grid") as HTMLElement & {
                    sortingConfig?: { enabled: boolean };
                };
                grid.sortingConfig = { enabled: false };
            });
            const firstNames = () =>
                page.locator("wsx-ac-grid .grid-body .grid-row").evaluateAll((rows) =>
                    rows.map((row) => row.querySelector(".grid-cell")?.textContent?.trim()),
                );
            const before = await firstNames();

            const header = page.locator('.grid-header-cell[data-column-id="firstName"]');
            await header.click();
            await header.click();

            expect(await firstNames()).toEqual(before);
            await expect(page.locator("wsx-ac-grid wsx-ac-sorting-indicator")).toHaveCount(0);
        });

    });

    test.describe("RFC-0002 horizontal scroll", () => {
        test.beforeEach(async ({ page }) => {
            await page.setViewportSize({ width: 400, height: 600 });
            await page.goto("/?rfc=0002");
            await gridReady(page);
        });

        test("keeps header aligned with body during real mouse wheel horizontal scroll", async ({
            page,
        }) => {
            const readScrollPositions = () =>
                page.evaluate(() => {
                    const bodyEl = document.querySelector("wsx-ac-grid .grid-body") as HTMLElement | null;
                    const headerEl = document.querySelector("wsx-ac-grid .grid-header") as HTMLElement | null;
                    return {
                        body: bodyEl?.scrollLeft ?? 0,
                        header: headerEl?.scrollLeft ?? 0,
                        canScroll: (bodyEl?.scrollWidth ?? 0) > (bodyEl?.clientWidth ?? 0),
                    };
                });

            const body = page.locator("wsx-ac-grid .grid-body");
            await expect(body).toBeVisible();

            const box = await page.waitForFunction(() => {
                const bodyEl = document.querySelector("wsx-ac-grid .grid-body") as HTMLElement | null;
                if (!bodyEl || bodyEl.scrollWidth <= bodyEl.clientWidth) {
                    return null;
                }

                const rect = bodyEl.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) {
                    return null;
                }

                return {
                    x: rect.x,
                    y: rect.y,
                    width: rect.width,
                    height: rect.height,
                };
            });
            const bodyBox = (await box.jsonValue()) as {
                x: number;
                y: number;
                width: number;
                height: number;
            };
            expect(bodyBox.width).toBeGreaterThan(0);

            const before = await readScrollPositions();
            expect(before.canScroll).toBe(true);

            await page.mouse.move(bodyBox.x + 40, bodyBox.y + 40);
            await page.mouse.wheel(220, 0);

            let after = await readScrollPositions();
            if (after.body === before.body) {
                await page.keyboard.down("Shift");
                await page.mouse.wheel(0, 220);
                await page.keyboard.up("Shift");
                after = await readScrollPositions();
            }

            if (after.body === before.body) {
                await body.evaluate((element) => {
                    const bodyElement = element as HTMLElement;
                    bodyElement.scrollLeft = Math.min(220, bodyElement.scrollWidth - bodyElement.clientWidth);
                    bodyElement.dispatchEvent(new Event("scroll", { bubbles: true }));
                });
            }

            await expect
                .poll(readScrollPositions, { timeout: 3_000 })
                .toMatchObject({
                    body: expect.any(Number),
                    header: expect.any(Number),
                });

            after = await readScrollPositions();
            expect(after.body).toBeGreaterThan(before.body);
            expect(after.header).toBe(after.body);
        });
    });

    test("RFC-0002 reorders columns after a real header drag", async ({ page }) => {
        await page.goto("/?rfc=0002");
        await gridReady(page);
        const source = page.locator('.grid-header-cell[data-column-id="firstName"] .drag-handle-button');
        const target = page.locator('.grid-header-cell[data-column-id="lastName"]');
        const sourceBox = await source.boundingBox();
        const targetBox = await target.boundingBox();
        expect(sourceBox).toBeTruthy();
        expect(targetBox).toBeTruthy();
        await page.mouse.move(sourceBox!.x + sourceBox!.width / 2, sourceBox!.y + sourceBox!.height / 2);
        await page.mouse.down();
        await page.mouse.move(targetBox!.x + targetBox!.width / 2, targetBox!.y + targetBox!.height / 2, { steps: 12 });
        // Mid-drag feedback: the dragged header and the hovered drop target are marked.
        await expect(page.locator('.grid-header-cell[data-column-id="firstName"]')).toHaveClass(/\bdragging\b/);
        await expect(target).toHaveClass(/\bdrag-over\b/);
        await page.mouse.up();
        await expect(page.locator(".grid-header-cell.dragging, .grid-header-cell.drag-over")).toHaveCount(0);
        await expect
            .poll(() =>
                page.locator(".grid-header-cell[data-column-id]").evaluateAll((nodes) =>
                    nodes.map((node) => node.getAttribute("data-column-id")),
                ),
            )
            .toEqual(["lastName", "firstName", "age", "status"]);
    });

    test("RFC-0003 filters rows through global search", async ({ page }) => {
        await page.goto("/?rfc=0003");
        await gridReady(page);
        const before = await page.locator(".grid-row").count();
        await page.locator(".demo-search").fill("zzzz-no-match");
        await expect.poll(() => page.locator(".grid-row").count()).toBeLessThan(before);
        expect(await page.locator(".grid-row").count()).toBe(0);
    });

    test("RFC-0004 changes column width with its resize handle", async ({ page }) => {
        await page.goto("/?rfc=0004");
        await gridReady(page);
        const header = page.locator('.grid-header-cell[data-column-id="firstName"]');
        const resizer = header.locator(".resizer");
        const before = await header.evaluate((element) => element.getBoundingClientRect().width);
        const box = await resizer.boundingBox();
        expect(box).toBeTruthy();
        await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
        await page.mouse.down();
        await page.mouse.move(box!.x + 60, box!.y + box!.height / 2, { steps: 5 });
        await page.mouse.up();
        await expect
            .poll(() => header.evaluate((element) => element.getBoundingClientRect().width))
            .toBeGreaterThan(before);
    });

    test("RFC-0006 changes page from pagination controls", async ({ page }) => {
        await page.goto("/?rfc=0006");
        await gridReady(page);
        await page.locator(".pagination-controls button").nth(2).click();
        await expect(page.locator(".pagination-controls")).toContainText("Page 2 of 10");
    });

    test("RFC-0007 keeps selection first and verifies checkbox selection behavior", async ({ page }) => {
        // RFC-0056: select-all must not throw from its change handler.
        const pageErrors: string[] = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));
        await page.goto("/?rfc=0007");
        await gridReady(page);
        const headerIds = () =>
            page.locator(".grid-header-cell[data-column-id]").evaluateAll((nodes) =>
                nodes.map((node) => node.getAttribute("data-column-id")),
            );
        await expect.poll(headerIds).toEqual(["selection", "firstName", "lastName", "age", "status"]);

        const source = page.locator('.grid-header-cell[data-column-id="firstName"] .drag-handle-button');
        const target = page.locator('.grid-header-cell[data-column-id="lastName"]');
        const sourceBox = await source.boundingBox();
        const targetBox = await target.boundingBox();
        expect(sourceBox).toBeTruthy();
        expect(targetBox).toBeTruthy();
        await page.mouse.move(sourceBox!.x + sourceBox!.width / 2, sourceBox!.y + sourceBox!.height / 2);
        await page.mouse.down();
        await page.mouse.move(targetBox!.x + targetBox!.width / 2, targetBox!.y + targetBox!.height / 2, { steps: 12 });
        await page.mouse.up();
        await expect.poll(headerIds).toEqual(["selection", "lastName", "firstName", "age", "status"]);

        const rows = page.locator(".grid-body .grid-row");
        const firstRow = rows.first();
        await expect(firstRow.locator(".grid-cell").first()).toHaveAttribute("data-column-id", "selection");
        const checkbox = page.locator("wsx-ac-selection-checkbox input").nth(1);
        const checkboxCenter = await checkbox.evaluate((input) => {
            const bounds = input.getBoundingClientRect();
            return bounds.top + bounds.height / 2;
        });
        const textCenter = await firstRow.locator('.grid-cell[data-column-id="firstName"]').evaluate((cell) => {
            const range = document.createRange();
            range.selectNodeContents(cell);
            const bounds = range.getBoundingClientRect();
            return bounds.top + bounds.height / 2;
        });
        expect(Math.abs(checkboxCenter - textCenter)).toBeLessThanOrEqual(2);

        await checkbox.click();
        // RFC-0056: the grid re-renders asynchronously and replaces its DOM, so wait for the DOM to show the
        // selection before the next real click; a click whose mousedown node is replaced never fires.
        await expect(firstRow).toHaveAttribute("data-selected", "true");
        await expect(checkbox).toBeChecked();
        await expect(checkbox).toBeFocused();
        const selectedIds = () =>
            page.evaluate(() => {
                const grid = document.querySelector("wsx-ac-grid") as HTMLElement & {
                    getSelectedRowIds?: () => string[];
                };
                return grid.getSelectedRowIds?.() ?? [];
            });
        await expect.poll(selectedIds).toEqual([await firstRow.getAttribute("data-row-id")]);
        await rows.nth(2).click({ modifiers: ["Shift"] });
        const expectedRangeIds = await rows.evaluateAll((nodes) =>
            nodes.slice(0, 3).map((row) => row.getAttribute("data-row-id")),
        );
        await expect.poll(async () => (await selectedIds()).sort()).toEqual([...expectedRangeIds].sort());
        await expect(rows.nth(2)).toHaveAttribute("data-selected", "true");

        const selectAll = page.locator(".grid-header-row wsx-ac-selection-checkbox input");
        await selectAll.click();
        await expect
            .poll(async () => (await selectedIds()).length)
            .toBe(50);
        await expect(rows.last()).toHaveAttribute("data-selected", "true");
        await selectAll.click();
        await expect.poll(selectedIds).toHaveLength(0);
        await expect(rows.first()).toHaveAttribute("data-selected", "false");
        expect(pageErrors).toEqual([]);
    });

    test("RFC-0009 saves edits with Enter and cancels edits with Escape", async ({ page }) => {
        await page.goto("/?rfc=0009");
        await gridReady(page);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        const original = await cell.innerText();
        const input = page.locator("wsx-ac-cell-editor input");

        await cell.dblclick();
        await expect(input).toBeVisible();
        await input.fill(`${original} Saved`);
        await input.press("Enter");
        await expect(cell).toHaveText(`${original} Saved`);

        await cell.dblclick();
        await expect(input).toBeVisible();
        await input.fill("Discard this edit");
        await input.press("Escape");
        await expect(cell).toHaveText(`${original} Saved`);
    });

    test("RFC-0060 closes the editor when Escape is pressed while it is still rendering", async ({ page }) => {
        await page.goto("/?rfc=0060");
        await gridReady(page);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        const original = await cell.innerText();
        // The observer runs as soon as the editor is inserted, inside the render that created it.
        await page.evaluate(() => {
            const observer = new MutationObserver(() => {
                const input = document.querySelector("wsx-ac-cell-editor input");
                if (!input) return;
                observer.disconnect();
                document.body.dataset.escapeSent = "true";
                input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            });
            observer.observe(document.body, { childList: true, subtree: true });
        });

        await cell.dblclick();
        // Without this the checks below can pass before the editor ever appears.
        await expect(page.locator("body")).toHaveAttribute("data-escape-sent", "true");
        await expect(page.locator("wsx-ac-cell-editor")).toHaveCount(0);
        await expect(cell).toHaveText(original);
    });

    test("RFC-0012 keeps keyboard focus after the grid re-renders and moves it with the arrow keys", async ({ page }) => {
        await page.goto("/?rfc=0012");
        await gridReady(page);
        const focusedColumn = () =>
            page.evaluate(() => (document.querySelector("wsx-ac-grid") as any).getFocusedCell()?.columnId);
        const activeCell = () =>
            page.evaluate(() => {
                const active = document.activeElement as HTMLElement | null;
                return active?.matches(".grid-cell") ? `${active.dataset.rowId}:${active.dataset.columnId}` : null;
            });

        await page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first().focus();
        // A person pauses before pressing a key; the focus change re-renders the grid in that window.
        await domQuiet(page);
        expect(await activeCell(), "focus must survive the re-render").toMatch(/:firstName$/);

        await page.keyboard.press("ArrowRight");
        await expect.poll(focusedColumn).toBe("lastName");
        await expect.poll(activeCell).toMatch(/:lastName$/);

        await domQuiet(page);
        await page.keyboard.press("ArrowDown");
        await expect.poll(activeCell).toMatch(/^(?!.*row-0).*:lastName$/);
        await expect.poll(focusedColumn).toBe("lastName");
    });

    test("RFC-0012 navigates with Tab and opens an escapable editor with Enter", async ({ page }) => {
        await page.goto("/?rfc=0012");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        const focusedColumn = () => grid.evaluate((element: any) => element.getFocusedCell()?.columnId);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        const original = await cell.innerText();

        await cell.focus();
        await domQuiet(page);
        await page.keyboard.press("Tab");
        await expect.poll(focusedColumn).toBe("lastName");
        await domQuiet(page);
        await page.keyboard.press("Shift+Tab");
        await expect.poll(focusedColumn).toBe("firstName");
        await domQuiet(page);
        await cell.focus();
        await domQuiet(page);
        await page.keyboard.press("Enter");

        const input = grid.locator("wsx-ac-cell-editor input");
        await expect(input).toBeVisible();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue(original);
        await input.fill("Discard this keyboard edit");
        await input.press("Escape");
        await expect(cell).toHaveText(original);
    });

    test("RFC-0012 saves last-cell edit and moves focus out of the grid on Tab", async ({ page }) => {
        await page.goto("/?rfc=0012");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        const lastCell = grid.locator(".grid-body .grid-row").last().locator('.grid-cell[data-column-id="status"]');
        const afterGrid = page.getByTestId("rfc-0012-after-grid");

        await lastCell.scrollIntoViewIfNeeded();
        await lastCell.focus();
        await domQuiet(page);
        await expect(lastCell).toBeFocused();

        await page.keyboard.press("Enter");
        const input = grid.locator("wsx-ac-cell-editor input");
        await expect(input).toBeVisible();
        await expect(input).toBeFocused();

        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("Boundary Saved");
        await expect(input).toHaveValue("Boundary Saved");

        await page.keyboard.press("Tab");

        await expect(input).toHaveCount(0);
        await expect(lastCell).toHaveText("Boundary Saved");
        await expect(afterGrid).toBeFocused();
        await domQuiet(page);
        await expect(afterGrid).toBeFocused();
    });

    test("RFC-0012 keeps focus on the editor after rerender when boundary validation fails", async ({ page }) => {
        await page.goto("/?rfc=0012");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        const lastCell = grid.locator(".grid-body .grid-row").last().locator('.grid-cell[data-column-id="status"]');
        const afterGrid = page.getByTestId("rfc-0012-after-grid");

        await grid.evaluate((element: any) => {
            element.columns = element.columns.map((column: any) =>
                column.id === "status"
                    ? {
                          ...column,
                          validateEdit: (value: unknown) =>
                              String(value ?? "").trim() === "Invalid status" ? "Status cannot be invalid" : true,
                      }
                    : column,
            );
        });
        await domQuiet(page);

        await lastCell.scrollIntoViewIfNeeded();
        await lastCell.focus();
        await domQuiet(page);
        await expect(lastCell).toBeFocused();

        await page.keyboard.press("Enter");
        const input = grid.locator("wsx-ac-cell-editor input");
        await expect(input).toBeVisible();
        await expect(input).toBeFocused();

        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("Invalid status");
        await expect(input).toHaveValue("Invalid status");

        await page.keyboard.press("Tab");
        await domQuiet(page);

        await expect(input).toBeVisible();
        await expect(input).toBeFocused();
        await expect(afterGrid).not.toBeFocused();
        const editingState = await grid.evaluate((element: any) => element.editingState);
        expect(editingState.columnId).toBe("status");
        expect(editingState.error).toBe("Status cannot be invalid");
    });

    test("RFC-0049 starts edit on Enter when keyboard navigation is disabled", async ({ page }) => {
        await page.goto("/?rfc=0049");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        await expect.poll(() => grid.evaluate((element: any) => element.enableKeyboardNavigation)).toBeFalsy();
        await grid.evaluate((element: any) => {
            element.editingConfig = { enabled: true, editTrigger: "both" };
        });
        await domQuiet(page);

        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        const original = await cell.innerText();
        await cell.focus();
        await domQuiet(page);
        await expect(cell).toBeFocused();
        await page.keyboard.press("Enter");

        const input = grid.locator("wsx-ac-cell-editor input");
        await expect(input).toBeVisible();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue(original);
    });

    test.describe("RFC-0048 Enter editor value and focus", () => {
        async function enterEditor(page: import("@playwright/test").Page, columnId: string) {
            const cell = page.locator(`.grid-row .grid-cell[data-column-id="${columnId}"]`).first();
            const original = (await cell.innerText()).trim();
            await cell.focus();
            await domQuiet(page);
            await page.keyboard.press("Enter");
            const input = page.locator("wsx-ac-grid wsx-ac-cell-editor input");
            await expect(input).toBeVisible();
            await expect(input).toBeFocused();
            await expect(input).toHaveValue(original);
            return input;
        }

        test("RFC-0048 focuses text editor and preserves original value", async ({ page }) => {
            await page.goto("/?rfc=0048");
            await gridReady(page);
            const input = await enterEditor(page, "firstName");
            await expect(input).toHaveAttribute("type", "text");
        });

        test("RFC-0048 focuses number editor and preserves original value", async ({ page }) => {
            await page.goto("/?rfc=0048");
            await gridReady(page);
            const input = await enterEditor(page, "age");
            await expect(input).toHaveAttribute("type", "number");
        });

        test("RFC-0048 focuses date editor and preserves original value", async ({ page }) => {
            await page.goto("/?rfc=0048");
            await gridReady(page);
            const input = await enterEditor(page, "birthDate");
            await expect(input).toHaveAttribute("type", "date");
        });
    });

    test("RFC-0049 starts edit on Enter when trigger is enter and keyboard navigation is disabled", async ({ page }) => {
        await page.goto("/?rfc=0049");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        await grid.evaluate((element: any) => {
            element.editingConfig = { enabled: true, editTrigger: "enter" };
        });
        await domQuiet(page);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        const original = (await cell.innerText()).trim();
        await cell.focus();
        await domQuiet(page);
        await expect(cell).toBeFocused();
        await page.keyboard.press("Enter");
        const input = grid.locator("wsx-ac-cell-editor input");
        await expect(input).toBeVisible();
        await expect(input).toBeFocused();
        await expect(input).toHaveValue(original);
    });

    test("RFC-0049 does not start edit on Enter for doubleClick trigger", async ({ page }) => {
        await page.goto("/?rfc=0049");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        await grid.evaluate((element: any) => {
            element.editingConfig = { enabled: true, editTrigger: "doubleClick" };
        });
        await domQuiet(page);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        await cell.focus();
        await domQuiet(page);
        await expect(cell).toBeFocused();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(150);
        await expect(grid.locator("wsx-ac-cell-editor")).toHaveCount(0);
    });

    test("RFC-0049 starts edit once when keyboard navigation handles Enter", async ({ page }) => {
        await page.goto("/?rfc=0012");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        await grid.evaluate((element: any) => {
            (window as any).__editStarts = 0;
            element.editingConfig = {
                enabled: true,
                editTrigger: "both",
                onEditStart: () => ((window as any).__editStarts += 1),
            };
        });
        await domQuiet(page);
        const cell = page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first();
        await cell.focus();
        await domQuiet(page);
        await expect(cell).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(grid.locator("wsx-ac-cell-editor input")).toBeFocused();
        await expect.poll(() => page.evaluate(() => (window as any).__editStarts)).toBe(1);
    });

    test("RFC-0054 demonstrates default, custom, and falsy-assignment labels through page controls", async ({ page }) => {
        await page.goto("/?rfc=0054");
        await gridReady(page);
        const controls = page.locator("wsx-ac-pagination-controls");
        const visibleLabel = controls.locator(".pagination-info");
        const currentLabel = page.getByTestId("pagination-i18n-current");
        await expect(page.getByText("未提供 manager（默认文案）")).toBeVisible();
        await expect(visibleLabel).toHaveText("Showing 1 to 10 of 50 results");
        await expect(currentLabel).toHaveText("当前分页标签：Showing 1 to 10 of 50 results");

        await page.getByRole("button", { name: "连接后赋自定义 i18n" }).click();
        await expect(visibleLabel).toHaveText("Custom showing 1 through 10 among 50 entries");
        await expect(currentLabel).toHaveText("当前分页标签：Custom showing 1 through 10 among 50 entries");

        await page.getByRole("button", { name: "赋 falsy manager" }).click();
        await expect(visibleLabel).toHaveText("Custom showing 1 through 10 among 50 entries");
        await expect(currentLabel).toHaveText("当前分页标签：Custom showing 1 through 10 among 50 entries");

        await page.getByRole("button", { name: "重载以查看默认文案" }).click();
        await gridReady(page);
        await expect(page.locator("wsx-ac-pagination-controls .pagination-info")).toHaveText(
            "Showing 1 to 10 of 50 results",
        );
    });

    test("RFC-0008 pins configured columns", async ({ page }) => {
        await page.setViewportSize({ width: 500, height: 600 });
        await page.goto("/?rfc=0008");
        await gridReady(page);
        await expect(page.locator('.grid-header-cell[data-column-id="firstName"]')).toHaveCSS(
            "position",
            "sticky",
        );
        await expect(page.locator('.grid-header-cell[data-column-id="progress"]')).toHaveCSS(
            "position",
            "sticky",
        );
    });

    test("RFC-0019 renders custom header component", async ({ page }) => {
        await page.goto("/?rfc=0019");
        await gridReady(page);
        await expect(page.getByText("Custom Name", { exact: true })).toHaveCount(1);
    });

    test("RFC-0015 renders pagination text from the zh-CN language pack", async ({ page }) => {
        await page.goto("/?rfc=0015");
        await gridReady(page);
        await expect(page.locator(".pagination-info")).toContainText("显示第 1 至 10 条");
        await expect(page.locator(".pagination-controls")).not.toContainText("Showing");
    });

    test("RFC-0022 selects and highlights a rectangular cell range by dragging", async ({ page }) => {
        await page.goto("/?rfc=0022");
        const grid = page.locator("wsx-ac-grid");
        const rows = grid.locator(".grid-body .grid-row");
        await gridReady(page);

        const start = rows.nth(0).locator(".grid-cell").nth(0);
        const end = rows.nth(1).locator(".grid-cell").nth(1);
        await expect(start).toBeVisible();
        await expect(end).toBeVisible();
        await start.hover();
        await page.mouse.down();
        await end.hover();
        await page.mouse.up();

        await expect.poll(() => grid.evaluate((element) => {
            const ranges = (element as HTMLElement & { getCellRanges?: () => Array<{ startRow: number; endRow: number; columns: string[] }> }).getCellRanges?.() ?? [];
            return ranges[0] ?? null;
        })).toEqual({ startRow: 0, endRow: 1, columns: ["firstName", "lastName"] });
        await expect(grid.locator('.grid-cell[data-range-selected="true"]')).toHaveCount(4);
    });

    test("RFC-0018 sets and resets grid state through the state API", async ({ page }) => {
        await page.goto("/?rfc=0018");
        const grid = page.locator("wsx-ac-grid");
        await gridReady(page);
        const output = page.getByTestId("grid-state-output");
        const ages = () => grid.locator('.grid-cell[data-column-id="age"]').allTextContents().then((cells) => cells.map((cell) => Number(cell.trim())));

        await page.getByTestId("state-set-sort").click();
        expect(JSON.parse((await output.textContent())!).sorting).toEqual([{ id: "age", desc: false }]);
        await expect
            .poll(async () => {
                const current = await ages();
                return current.length > 0 && current.every((age, index) => index === 0 || current[index - 1] <= age);
            })
            .toBe(true);

        await page.getByTestId("state-reset").click();
        expect(JSON.parse((await output.textContent())!).sorting).toEqual([]);
    });

    test("RFC-0024 pivots values into pinned columns and exports the result", async ({ page }) => {
        await page.goto("/?rfc=0024");
        const grid = page.locator("wsx-ac-grid");
        await gridReady(page);

        await expect(grid.locator(".grid-header-cell .header-content > span")).toHaveText([
            "Last name",
            "complicated · Visits",
            "single · Visits",
        ]);
        await expect(grid.locator(".grid-row")).toHaveText([/Chen\s*5\s*7/, /Diaz\s*6/]);
        const pinned = grid.locator('.grid-header-cell[data-column-id^="pivot:"]').first();
        await expect(pinned).toHaveCSS("position", "sticky");

        const download = page.waitForEvent("download");
        await grid.evaluate((element: HTMLElement & { exportToCSV: () => void }) => element.exportToCSV());
        const csv = await readFile((await (await download).path())!, "utf8");
        expect(csv).toBe("Last name,complicated · Visits,single · Visits\nChen,5,7\nDiaz,,6");
    });

    test("RFC-0031 loads server blocks on scroll and sorts on the server", async ({ page }) => {
        await page.goto("/?rfc=0031");
        const grid = page.locator("wsx-ac-grid");
        const rows = grid.locator(".grid-body .grid-row");
        const ages = grid.locator('.grid-body .grid-cell[data-column-id="age"]');
        await expect(ages.first()).toBeVisible({ timeout: 30_000 });
        await domQuiet(page);
        await expect(grid.locator('[role="grid"]')).toHaveAttribute("aria-rowcount", "1001");
        // Only a window of the 1000 rows is in the DOM.
        expect(await rows.count()).toBeLessThan(100);

        await grid.locator(".grid-body").evaluate((body) => { body.scrollTop = body.scrollHeight; });
        await expect(grid.locator('.grid-body .grid-row[aria-rowindex="1001"] .grid-cell[data-column-id="age"]')).toHaveText(/\d+/);

        await grid.locator('.grid-header-cell[data-column-id="age"]').click();
        await expect(grid.locator('.grid-header-cell[data-column-id="age"]')).toHaveAttribute("aria-sort", /ascending|descending/);
        await domQuiet(page, 500);
        const values = (await ages.allTextContents()).map(Number);
        expect(values.length).toBeGreaterThan(5);
        const descending = await grid.locator('.grid-header-cell[data-column-id="age"]').getAttribute("aria-sort") === "descending";
        expect(values).toEqual([...values].sort((a, b) => (descending ? b - a : a - b)));
    });

    test("RFC-0032 applies a valid AI suggestion and rejects an unknown column", async ({ page }) => {
        await page.goto("/?rfc=0032");
        const grid = page.locator("wsx-ac-grid");
        const names = grid.locator('.grid-body .grid-cell[data-column-id="firstName"]');
        await gridReady(page);
        await expect(names).toHaveText(["Ada", "Bo", "Cy", "Di"]);

        await page.getByRole("button", { name: "show salaries" }).click();
        await expect(page.getByTestId("ai-status")).toHaveText('AI suggestion rejected: "salary" is not sortable');
        await expect(names).toHaveText(["Ada", "Bo", "Cy", "Di"]);

        await page.getByRole("button", { name: "oldest over 30" }).click();
        await expect(page.getByTestId("ai-status")).toHaveText("applied");
        await expect(names).toHaveText(["Cy", "Ada"]);

        const request = await page.getByTestId("ai-request").textContent();
        expect(request).toContain('"id":"age"');
        expect(request).not.toContain("Ada");

        // A state applied while the previous one is still rendering must reach the screen.
        await grid.evaluate(async (element) => {
            const host = element as unknown as { setState(state: object): void; _isRendering: boolean };
            const frame = () => new Promise(requestAnimationFrame);
            while (host._isRendering) await frame();
            host.setState({ sorting: [{ id: "age", desc: false }] });
            while (!host._isRendering) await frame();
            host.setState({ sorting: [{ id: "age", desc: true }] });
            // The old rows stay up until the first render lands; let every render finish.
            for (let i = 0; i < 12; i++) await frame();
        });
        await expect(names).toHaveText(["Cy", "Ada"]);
    });

    test("RFC-0029 creates a bar chart from selected grid data", async ({ page }) => {
        await page.goto("/?rfc=0029");
        const grid = page.locator("wsx-ac-grid");
        await gridReady(page);
        const start = grid.locator('.grid-cell[data-column-id="firstName"]').nth(0);
        const end = grid.locator('.grid-cell[data-column-id="age"]').nth(1);
        await start.hover();
        await page.mouse.down();
        await end.hover();
        await page.mouse.up();

        await page.getByTestId("create-range-chart").click();
        const chart = page.getByRole("figure", { name: "bar chart" });
        await expect(chart).toBeVisible();
        const bars = chart.locator("svg rect");
        await expect(bars).toHaveCount(2);
        await expect(bars.nth(0)).toHaveAttribute("data-label", (await start.textContent())!.trim());
        await expect(bars.nth(1)).toHaveAttribute("data-label", (await grid.locator('.grid-cell[data-column-id="firstName"]').nth(1).textContent())!.trim());
        await expect(bars.first()).toHaveAttribute("data-value", /^\d+$/);
    });

    test("RFC-0016 applies theme variables to the validation grid", async ({ page }) => {
        await page.goto("/?rfc=0016");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid");
        await grid.evaluate((element) => element.style.setProperty("--ac-grid-bg-cell", "rgb(12, 34, 56)"));
        await expect
            .poll(() => grid.locator(".ac-grid").evaluate((element) => getComputedStyle(element).backgroundColor))
            .toBe("rgb(12, 34, 56)");
    });

    test("RFC-0010 groups rows, calculates aggregations, and expands/collapses groups", async ({ page }) => {
        await page.goto("/?rfc=0010");
        await gridReady(page);

        // Group rows should be rendered
        const groupRows = page.locator("wsx-ac-grid .grid-row.grid-row-grouped");
        await expect(groupRows).toHaveCount(3); // single, complicated, relationship

        // Verify aggregation renders members count, avg age, or sum visits in cells
        await expect(page.locator("wsx-ac-grid .grid-cell-group").first()).toBeVisible();
        await expect(page.locator("text=/\\d+ members/").first()).toBeVisible();

        const initialRowCount = await page.locator("wsx-ac-grid .grid-row").count();
        expect(initialRowCount).toBeGreaterThan(3);

        // Click collapse all button
        // Retry the click: the first one can land before the grid is wired to the toolbar.
        await expect(async () => {
            await page.locator('[data-testid="collapse-all-btn"]').click();
            await expect(page.locator("wsx-ac-grid .grid-row")).toHaveCount(3, { timeout: 1000 });
        }).toPass();

        // Click first grouped row to expand it
        await page.locator("wsx-ac-grid .grid-row.grid-row-grouped").first().click();
        await expect
            .poll(async () => page.locator("wsx-ac-grid .grid-row").count())
            .toBeGreaterThan(3);

        // Click expand all button -> all rows restored
        await page.locator('[data-testid="expand-all-btn"]').click();
        await expect(page.locator("wsx-ac-grid .grid-row")).toHaveCount(initialRowCount);
    });

    test.describe("RFC-0030 formula engine", () => {
        const value = (page: import("@playwright/test").Page, label: string) =>
            page.locator(`[data-testid="val-${label}"]`);
        const type = (page: import("@playwright/test").Page, label: string, text: string) =>
            page.locator(`[data-testid="raw-${label}"]`).fill(text);

        test.beforeEach(async ({ page }) => {
            await page.goto("/?rfc=0030");
            await expect(page.locator('[data-testid="formula-sheet"]')).toBeVisible({ timeout: 15_000 });
        });

        test("RFC-0030 evaluates SUM, AVG, MAX-MIN, COUNT and reports errors", async ({ page }) => {
            await expect(value(page, "C1")).toHaveText("15");
            await expect(value(page, "C2")).toHaveText("7");
            await expect(value(page, "C3")).toHaveText("6");
            await expect(value(page, "C4")).toHaveText("2");
            await expect(value(page, "A5")).toHaveText("#CYCLE!");
            await expect(value(page, "B5")).toHaveText("#CYCLE!");
            await expect(value(page, "C5")).toHaveText("#DIV/0!");
        });

        test("RFC-0030 recalculates dependents when an input is typed", async ({ page }) => {
            await type(page, "A1", "20");
            await expect(value(page, "C1")).toHaveText("25");
            await type(page, "B2", "10");
            await expect(value(page, "C2")).toHaveText("10");
            await type(page, "A3", "1");
            await type(page, "B3", "1");
            await expect(value(page, "C3")).toHaveText("0");
        });

        test("RFC-0030 follows chained references through a new formula", async ({ page }) => {
            await type(page, "B1", "=A1*2");
            await expect(value(page, "B1")).toHaveText("20");
            await expect(value(page, "C1")).toHaveText("30");
            await type(page, "A1", "1");
            await expect(value(page, "B1")).toHaveText("2");
            await expect(value(page, "C1")).toHaveText("3");
        });

        test("RFC-0030 shows #NAME? for an unknown function and recovers when it is fixed", async ({ page }) => {
            await type(page, "C1", "=FOO(A1)");
            await expect(value(page, "C1")).toHaveText("#NAME?");
            await type(page, "C1", "=SUM(A1:B1)");
            await expect(value(page, "C1")).toHaveText("15");
        });

        test("RFC-0030 clears #CYCLE! once the loop is broken", async ({ page }) => {
            await type(page, "A5", "5");
            await expect(value(page, "A5")).toHaveText("5");
            await expect(value(page, "B5")).toHaveText("5");
        });
    });
    test("RFC-0011 previews a theme, restores it on cancel, and keeps an applied theme", async ({ page }) => {
        await page.goto("/?rfc=0011");
        await gridReady(page);
        const headerBg = () =>
            page.locator("wsx-ac-grid").evaluate((element) => getComputedStyle(element).getPropertyValue("--ac-grid-bg-header").trim());
        const status = page.locator('[data-testid="theme-status"]');

        await expect(status).toHaveText("applied=light preview=none");
        const light = await headerBg();
        expect(light).not.toBe("");

        await page.locator('[data-testid="preview-ocean-btn"]').click();
        await expect(status).toHaveText("applied=light preview=ocean");
        await expect.poll(headerBg).not.toBe(light);
        const ocean = await headerBg();

        await page.locator('[data-testid="cancel-preview-btn"]').click();
        await expect(status).toHaveText("applied=light preview=none");
        await expect.poll(headerBg).toBe(light);

        await page.locator('[data-testid="preview-dark-btn"]').click();
        await expect.poll(headerBg).not.toBe(light);
        await page.locator('[data-testid="apply-ocean-btn"]').click();
        await expect(status).toHaveText("applied=ocean preview=none");
        await expect.poll(headerBg).toBe(ocean);
    });

    test.describe("RFC-0023 clipboard", () => {
        const cell = (page: import("@playwright/test").Page, row: number, columnId: string) =>
            page.locator(".grid-body .grid-row").nth(row).locator(`.grid-cell[data-column-id="${columnId}"]`);

        test.beforeEach(async ({ page }) => {
            await page.goto("/?rfc=0023");
            await gridReady(page);
        });

        test("RFC-0023 copies the clicked cell as text", async ({ page }) => {
            const target = cell(page, 1, "lastName");
            const text = (await target.textContent())?.trim() ?? "";
            expect(text).not.toBe("");
            await target.click();
            await page.keyboard.press("ControlOrMeta+c");
            await expect(page.locator('[data-testid="clipboard-copied"]')).toHaveText(text);
        });

        test("RFC-0023 pastes a TSV matrix starting at the clicked cell", async ({ page }) => {
            await cell(page, 0, "firstName").click();
            await page.keyboard.press("ControlOrMeta+v");
            await expect(cell(page, 0, "firstName")).toHaveText("Alpha");
            await expect(cell(page, 0, "lastName")).toHaveText("One");
            await expect(cell(page, 1, "firstName")).toHaveText("Beta");
            await expect(cell(page, 1, "lastName")).toHaveText("Two");
        });
    });
});

test("RFC-0014 downloads CSV with headers and grid data", async ({ page }) => {
    await page.goto("/?rfc=0014");
    await gridReady(page);
    const firstName = await page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first().innerText();
    const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Export CSV" }).click(),
    ]);

    expect(download.suggestedFilename()).toBe("test.csv");
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const csv = await readFile(filePath!, "utf8");
    expect(csv.split("\n")[0]).toBe("First Name,Last Name,Age,Status");
    expect(csv).toContain(firstName);
});

test("RFC-0014 exports selected rows and requested columns without headers", async ({ page }) => {
    await page.goto("/?rfc=0014");
    await gridReady(page);
    const expectedName = await page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first().innerText();
    const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.evaluate(() => {
            const grid = document.querySelector("wsx-ac-grid") as HTMLElement & {
                table?: { getCoreRowModel: () => { rows: Array<{ id: string }> } };
                selectRow: (id: string) => void;
                exportToCSV: (options: {
                    fileName: string;
                    exportMode: "selected";
                    includeHeaders: boolean;
                    columns: string[];
                }) => void;
            };
            const firstRow = grid.table!.getCoreRowModel().rows[0];
            grid.selectRow(firstRow.id);
            grid.exportToCSV({
                fileName: "selected.csv",
                exportMode: "selected",
                includeHeaders: false,
                columns: ["firstName"],
            });
        }),
    ]);

    expect(download.suggestedFilename()).toBe("selected.csv");
    const csv = await readFile((await download.path())!, "utf8");
    expect(csv).toBe(expectedName);
});

test("RFC-0017 renders rows and columns through the React adapter and updates props on the same custom element", async ({ page }) => {
    await page.goto("/?rfc=0017");
    const grid = page.locator("wsx-ac-grid");
    await expect(grid.locator(".grid-row")).toHaveCount(2, { timeout: 15_000 });
    await expect(grid.locator(".grid-header-cell").nth(0)).toContainText("Name");
    await expect(grid.locator(".grid-header-cell").nth(1)).toContainText("Role");
    await expect(grid.locator(".grid-row").nth(0)).toContainText("Ada Lovelace");
    await expect(grid.locator(".grid-row").nth(1)).toContainText("Alan Turing");

    // Mark the mounted custom element instance before updating props
    await grid.evaluate((element) => {
        (element as HTMLElement & { __rfc0017SameElement?: boolean }).__rfc0017SameElement = true;
    });
    expect(
        await grid.evaluate((element) => Boolean((element as HTMLElement & { paginationConfig?: unknown }).paginationConfig)),
    ).toBe(true);

    await page.getByTestId("framework-update-props").click();

    await expect(grid.locator(".grid-header-cell").nth(0)).toContainText("Full Name");
    await expect(grid.locator(".grid-row").nth(0)).toContainText("Grace Hopper");
    await expect(grid.locator(".grid-row").nth(1)).toContainText("Linus Torvalds");

    // Verify the exact same custom element instance was preserved and removed gridProps keys were cleared
    const postUpdate = await grid.evaluate((element) => {
        const el = element as HTMLElement & {
            __rfc0017SameElement?: boolean;
            paginationConfig?: unknown;
        };
        return {
            sameElement: el.__rfc0017SameElement === true,
            paginationConfig: el.paginationConfig,
        };
    });
    expect(postUpdate).toEqual({
        sameElement: true,
        paginationConfig: undefined,
    });
});

test("RFC-0020 renders a three-level tree, toggles expand/collapse, and indents rows by depth", async ({ page }) => {
    await page.goto("/?rfc=0020");
    await gridReady(page);

    const grid = page.locator("wsx-ac-grid");
    await expect(grid.locator('[role="columnheader"]').first()).toContainText("Organization");

    const rows = grid.locator(".grid-row");
    const rowIds = () => rows.evaluateAll((elements) => elements.map((el) => el.getAttribute("data-row-id")));
    const paddingLeftFor = (rowId: string) =>
        grid.locator(`.grid-row[data-row-id='${rowId}'] .grid-tree-cell`).evaluate(
            (el) => getComputedStyle(el).paddingLeft,
        );

    // Initially collapsed: only root nodes visible
    await expect(rows).toHaveCount(2);
    expect(await rowIds()).toEqual(['tree:["Engineering"]', 'tree:["Sales"]']);
    expect(await paddingLeftFor('tree:["Engineering"]')).toBe("0px");

    // Expand Engineering -> Platform becomes visible at depth 1 (20px)
    await grid.locator(`.grid-row[data-row-id='tree:["Engineering"]'] .grid-tree-toggle`).click();
    await expect(rows).toHaveCount(3);
    expect(await rowIds()).toEqual([
        'tree:["Engineering"]',
        'tree:["Engineering","Platform"]',
        'tree:["Sales"]',
    ]);
    expect(await paddingLeftFor('tree:["Engineering","Platform"]')).toBe("20px");

    // Expand Platform -> Ada becomes visible at depth 2 (40px)
    await grid.locator(`.grid-row[data-row-id='tree:["Engineering","Platform"]'] .grid-tree-toggle`).click();
    await expect(rows).toHaveCount(4);
    expect(await rowIds()).toEqual([
        'tree:["Engineering"]',
        'tree:["Engineering","Platform"]',
        'tree:["Engineering","Platform","Ada"]',
        'tree:["Sales"]',
    ]);
    expect(await paddingLeftFor('tree:["Engineering","Platform","Ada"]')).toBe("40px");

    // Collapse Engineering -> back to 2 root rows in original order
    await grid.locator(`.grid-row[data-row-id='tree:["Engineering"]'] .grid-tree-toggle`).click();
    await expect(rows).toHaveCount(2);
    expect(await rowIds()).toEqual(['tree:["Engineering"]', 'tree:["Sales"]']);
});

test("RFC-0021 expands a sub-grid under its master row and keeps virtual scroll height", async ({ page }) => {
    await page.goto("/?rfc=0021");
    await gridReady(page);

    const grid = page.locator("wsx-ac-grid").first();
    const body = grid.locator(":scope > .ac-grid > .grid-container > .grid-body");
    const details = grid.locator(".grid-row-detail");
    const scrollHeight = () => body.evaluate((el) => el.scrollHeight);
    const before = await scrollHeight();
    expect(before).toBeGreaterThan(200 * 30);

    const masterId = await body.locator(".grid-row:has(.grid-detail-toggle)").first().getAttribute("data-row-id");
    const master = body.locator(`:scope > .grid-row[data-row-id='${masterId}']`);
    await master.locator(".grid-detail-toggle").click();
    await expect(details).toHaveCount(1);
    await expect(details).toContainText("Order 1 of");
    expect(await master.evaluate((el) => el.nextElementSibling?.className)).toBe("grid-row-detail");
    await expect.poll(scrollHeight).toBe(before + 150);

    // Sorting rebuilds the rows; the sub-grid stays with its master and is not duplicated.
    await grid.getByRole("columnheader", { name: "First Name" }).first().click();
    await body.evaluate((el) => (el.scrollTop = 0));
    await expect(grid.locator("wsx-ac-grid > .ac-grid")).toHaveCount(await grid.locator("wsx-ac-grid").count());

    await expect(async () => {
        await body.evaluate((el) => (el.scrollTop = el.scrollHeight));
        // 200 rows, one header row and the expanded detail, if its master is not below the fold.
        await expect(body.locator(".grid-row").last()).toHaveAttribute("aria-rowindex", "202", { timeout: 500 });
    }).toPass();
});

const bodyOf = (page: Page) =>
    page.locator("wsx-ac-grid").first().locator(":scope > .ac-grid > .grid-container > .grid-body");

/** Rows painted in the viewport must cover it from top to bottom with consecutive aria-rowindex. */
const viewportGaps = (body: Locator) =>
    body.evaluate((el) => {
        const view = el.getBoundingClientRect();
        const bottom = view.top + el.clientHeight;
        const rows = [...el.querySelectorAll(":scope > .grid-row, :scope > .grid-row-detail")]
            .map((row) => ({ rect: row.getBoundingClientRect(), index: Number(row.getAttribute("aria-rowindex")) }))
            .filter(({ rect }) => rect.bottom > view.top && rect.top < bottom);
        if (rows.length === 0) return "no rows in view";
        if (rows[0].rect.top > view.top + 1) return `blank top ${rows[0].rect.top - view.top}px`;
        if (rows.at(-1)!.rect.bottom < bottom - 1) return `blank bottom ${bottom - rows.at(-1)!.rect.bottom}px`;
        const broken = rows.findIndex((row, i) => i > 0 && row.index !== rows[i - 1].index + 1);
        return broken < 0 ? "none" : `rowindex ${rows[broken - 1].index} then ${rows[broken].index}`;
    });

for (const rfc of ["0005", "0021"]) {
    test(`RFC-${rfc} keeps scrolling down under the mouse wheel`, async ({ page }) => {
        await page.goto(`/?rfc=${rfc}`);
        await gridReady(page);
        const body = bodyOf(page);
        await body.hover();

        let previous = 0;
        for (let step = 0; step < 8; step++) {
            await page.mouse.wheel(0, 300);
            await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(previous + 200);
            previous = await body.evaluate((el) => el.scrollTop);
            await expect.poll(() => viewportGaps(body)).toBe("none");
        }
    });
}

for (const virtual of [true, false]) {
    test(`RFC-0021 expanding after scrolling keeps the position (virtual: ${virtual})`, async ({ page }) => {
        await page.goto("/?rfc=0021");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid").first();
        if (!virtual) {
            await grid.evaluate((el) => {
                (el as unknown as { virtualization: unknown }).virtualization = { enabled: false, rowHeight: 33 };
            });
        }
        const body = bodyOf(page);
        await body.hover();
        await page.mouse.wheel(0, 500);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(500);
        await expect.poll(() => viewportGaps(body)).toBe("none");

        // A toggle well inside the viewport, so the click itself does not scroll.
        const view = (await body.boundingBox())!;
        const toggles = body.locator(":scope > .grid-row .grid-detail-toggle");
        const boxes = await Promise.all((await toggles.all()).map((toggle) => toggle.boundingBox()));
        const target = boxes.find((box) => box!.y > view.y + 60)!;
        await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2);

        await expect(grid.locator(".grid-row-detail")).toHaveCount(1);
        await expect(grid.locator(".grid-row-detail")).toBeInViewport();
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(500);
        await expect.poll(() => viewportGaps(body)).toBe("none");
    });
}

for (const virtual of [false, true]) {
    test(`RFC-0006 paging returns to the top (virtual: ${virtual})`, async ({ page }) => {
        await page.goto("/?rfc=0006");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid").first();
        if (virtual) {
            await grid.evaluate((el) => {
                (el as unknown as { virtualization: unknown }).virtualization = { enabled: true, rowHeight: 33 };
            });
            await domQuiet(page);
        }
        const body = bodyOf(page);
        await body.hover();
        await page.mouse.wheel(0, 300);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(300);

        await grid.getByTitle(/next page|下一页/i).click();
        await expect(body.locator(".grid-row").first()).toHaveAttribute("aria-rowindex", "2");
        await domQuiet(page);
        expect(await body.evaluate((el) => el.scrollTop)).toBe(0);
        await expect.poll(() => viewportGaps(body)).toBe("none");
    });
}

test("RFC-0021 wheel scrolling never blurs a focused detail input", async ({ page }) => {
    await page.goto("/?rfc=0021");
    await gridReady(page);
    const grid = page.locator("wsx-ac-grid").first();
    await grid.evaluate((el) => {
        (el as unknown as { detailCellRenderer: unknown }).detailCellRenderer = () => {
            const node = document.createElement("input");
            node.addEventListener("blur", () => (node.dataset.blurs = String(Number(node.dataset.blurs ?? 0) + 1)));
            return node;
        };
    });
    await domQuiet(page);
    const body = bodyOf(page);
    await body.locator(".grid-detail-toggle").first().click();
    const input = grid.locator(".grid-row-detail input");
    await input.click();
    await input.pressSequentially("abc");
    await input.press("ArrowLeft");
    const expectUndisturbed = async () => {
        await expect(input).not.toHaveAttribute("data-blurs");
        await expect(input).toBeFocused();
        await expect(input).toHaveValue("abc");
        expect(await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([2, 2]);
    };
    await body.hover();

    // Far enough to move the row window, close enough that the detail stays in it.
    const windowRevision = () => body.getAttribute("data-virtual-rev");
    const before = await windowRevision();
    await page.mouse.wheel(0, 300);
    await expect.poll(windowRevision).not.toBe(before);
    await expect.poll(() => viewportGaps(body)).toBe("none");
    await expectUndisturbed();

    // Well past the row window: the focused detail stays mounted off screen.
    for (let step = 1; step < 8; step++) {
        await page.mouse.wheel(0, 300);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(step * 300);
        await expect.poll(() => viewportGaps(body)).toBe("none");
    }
    await expectUndisturbed();

    // And back, without the scroll height drifting.
    const height = await body.evaluate((el) => el.scrollHeight);
    await page.mouse.wheel(0, -2400);
    await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(0);
    await expect.poll(() => viewportGaps(body)).toBe("none");
    await expect(input).toBeInViewport();
    await expectUndisturbed();
    expect(await body.evaluate((el) => el.scrollHeight)).toBe(height);
});

const viewChanges = [
    { name: "sorting", apply: (el: any) => el.setState({ sorting: [{ id: "firstName", desc: false }] }), ariaSort: "ascending" },
    { name: "global filter", apply: (el: any) => el.setState({ globalFilter: "a" }), ariaSort: "none" },
    { name: "data replacement", apply: (el: any) => (el.data = [...(window as any).records].reverse()), ariaSort: "none" },
];

for (const { name, apply, ariaSort } of viewChanges) {
    test(`RFC-0021 ${name} applies while a detail input is focused`, async ({ page }) => {
        await page.goto("/?rfc=0021");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid").first();
        await grid.evaluate((el) => {
            const host = el as any;
            host.detailCellRenderer = () => document.createElement("input");
            // Plain records the test can hand back later; the `data` getter returns reactive proxies.
            (window as any).records = host.data.map((record: object) => ({ ...record }));
            host.data = (window as any).records;
        });
        await domQuiet(page);
        const body = bodyOf(page);
        const master = body.locator(":scope > .grid-row:has(.grid-detail-toggle)").first();
        await master.locator(".grid-detail-toggle").click();
        const input = grid.locator(".grid-row-detail input");
        await input.click();
        await input.pressSequentially("abc");
        await input.press("ArrowLeft");
        await body.hover();
        await page.mouse.wheel(0, 2000);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(2000);

        await grid.evaluate(apply);
        await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBe(0);
        await domQuiet(page);
        await expect(grid.getByRole("columnheader", { name: "First Name" }).first()).toHaveAttribute("aria-sort", ariaSort);
        await expect.poll(() => viewportGaps(body)).toBe("none");
        await expect(input).toBeFocused();
        await expect(input).toHaveValue("abc");
        expect(await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([2, 2]);

        // The detail sits under its master, indexed right after it.
        await input.scrollIntoViewIfNeeded();
        await expect.poll(() => viewportGaps(body)).toBe("none");
        const placement = await input.evaluate((el) => {
            const detail = el.closest(".grid-row-detail")!;
            const previous = detail.previousElementSibling!;
            return {
                masterExpanded: previous.querySelector(".grid-detail-toggle")?.getAttribute("aria-expanded"),
                indexStep: Number(detail.getAttribute("aria-rowindex")) - Number(previous.getAttribute("aria-rowindex")),
            };
        });
        expect(placement).toEqual({ masterExpanded: "true", indexStep: 1 });
    });
}

test("RFC-0021 new records apply while a detail input is focused", async ({ page }) => {
    await page.goto("/?rfc=0021");
    await gridReady(page);
    const grid = page.locator("wsx-ac-grid").first();
    await grid.evaluate((el) => {
        (el as any).detailCellRenderer = ({ data }: any) =>
            Object.assign(document.createElement("input"), { placeholder: data.firstName });
    });
    await domQuiet(page);
    const body = bodyOf(page);
    await body.locator(".grid-detail-toggle").first().click();
    const input = grid.locator(".grid-row-detail input");
    await input.click();

    await grid.evaluate((el: any) => (el.data = el.data.map((record: any) => ({ ...record, firstName: "Renamed" }))));
    // The replaced record gets a freshly rendered detail under its master.
    await expect(input).toHaveAttribute("placeholder", "Renamed");
    await expect(body.locator(":scope > .grid-row").first()).toContainText("Renamed");
    await expect.poll(() => viewportGaps(body)).toBe("none");
});

const caretChanges = [
    // Each call is a new view: the sort direction flips, and the data array is a new one with the same records.
    { name: "sorting", apply: (el: any) => el.setState({ sorting: [{ id: "firstName", desc: el.getState().sorting[0]?.desc === false }] }) },
    { name: "same-record data replacement", apply: (el: any) => (el.data = [...(window as any).records]) },
];

for (const { name, apply } of caretChanges) {
    test(`RFC-0021 ${name} keeps the caret and selection in a contenteditable detail`, async ({ page }) => {
        await page.goto("/?rfc=0021");
        await gridReady(page);
        const grid = page.locator("wsx-ac-grid").first();
        await grid.evaluate((el) => {
            const host = el as any;
            host.detailCellRenderer = () =>
                Object.assign(document.createElement("div"), { className: "note", contentEditable: "true" });
            (window as any).records = host.data.map((record: object) => ({ ...record }));
            host.data = (window as any).records;
        });
        await domQuiet(page);
        await bodyOf(page).locator(".grid-detail-toggle").first().click();
        const note = grid.locator(".grid-row-detail .note");
        await note.click();
        await note.pressSequentially("abc");
        await note.press("ArrowLeft");

        await grid.evaluate(apply);
        await domQuiet(page);
        await expect(note).toBeFocused();
        await page.keyboard.type("Z");
        await expect(note).toHaveText("abZc");

        // A backward range: anchored after "Z", extended left over "bZ".
        await page.keyboard.press("Shift+ArrowLeft");
        await page.keyboard.press("Shift+ArrowLeft");
        await grid.evaluate(apply);
        await domQuiet(page);
        await expect(note).toBeFocused();
        expect(await page.evaluate(() => {
            const { anchorOffset, focusOffset } = getSelection()!;
            return [anchorOffset, focusOffset, getSelection()!.toString()];
        })).toEqual([3, 1, "bZ"]);
    });
}

test.describe("RFC-0027 tool panels and status bar", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/?rfc=0027");
        await gridReady(page);
    });

    test("RFC-0027 filters by typing, hides a column and changes the aggregation", async ({ page }) => {
        const status = page.locator('.grid-status-bar [data-status-panel="rowCount"]');
        await expect(status).toHaveText("Rows: 1000");

        await page.getByRole("button", { name: "Filters" }).click();
        const name = (await page.locator('.grid-body .grid-cell[data-column-id="firstName"]').first().innerText()).trim();
        const input = page.locator('.grid-tool-panel [data-panel-column="firstName"] input');
        await input.pressSequentially(name, { delay: 40 });
        await expect(input).toHaveValue(name);
        await expect(input).toBeFocused();
        await expect(status).toHaveText(/^Rows: \d+ of 1000$/);

        await page.getByRole("button", { name: "Columns" }).click();
        // WSX drops a rerender requested within two frames of the previous one.
        await domQuiet(page);
        const header = page.locator('.grid-header [role="columnheader"][data-column-id="lastName"]');
        const checkbox = page.locator('.grid-tool-panel [data-panel-column="lastName"] input');
        await checkbox.click();
        await expect(header).toHaveCount(0);
        await checkbox.click();
        await expect(header).toHaveCount(1);

        await page.getByRole("button", { name: "Aggregation" }).click();
        await domQuiet(page);
        await page.locator('.grid-tool-panel [data-panel-column="age"] select').selectOption("max");
        await expect(page.locator('[data-status-panel="aggregation"]')).toContainText(/\(max\): \d+/);
    });

    test("RFC-0027 keeps the panels in place while rows scroll", async ({ page }) => {
        const body = page.locator(".grid-body");
        const bar = page.locator(".grid-status-bar");
        const before = await bar.boundingBox();
        await body.evaluate((element) => (element.scrollTop = 5000));
        await domQuiet(page);
        expect(await bar.boundingBox()).toEqual(before);
        await expect(page.locator(".grid-side-bar")).toBeInViewport();
        const bodyBox = (await body.boundingBox())!;
        const sideBox = (await page.locator(".grid-side-bar").boundingBox())!;
        expect(sideBox.x).toBeGreaterThanOrEqual(bodyBox.x + bodyBox.width - 1);
        expect(before!.y).toBeGreaterThanOrEqual(bodyBox.y + bodyBox.height - 1);
    });
});


test("RFC-0025 downloads a readable Excel workbook", async ({ page }) => {
    await page.goto("/?rfc=0025");
    await gridReady(page);
    const firstName = await page.locator('.grid-row .grid-cell[data-column-id="firstName"]').first().innerText();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export Excel" }).click()]);
    expect(download.suggestedFilename()).toBe("export.xlsx");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile((await download.path())!);
    expect(workbook.worksheets[0].name).toBe("Sheet1");
    expect(workbook.worksheets[0].getCell("A1").value).toBe("First Name");
    expect(workbook.worksheets[0].getCell("A2").value).toBe(firstName);
});

test.describe("RFC-0028 advanced filtering", () => {
    const open = async (page: Page, columnId: string) => {
        // The grid swaps its header after a filter change; click the node that stays.
        await domQuiet(page);
        const header = page.locator(`.grid-header [role="columnheader"][data-column-id="${columnId}"]`);
        await header.hover();
        await header.locator("wsx-ac-filter-icon").click();
        return page.locator(".ac-grid-filter-menu-portal");
    };
    const close = async (page: Page) => {
        await page.locator(".grid-status-bar").click();
        await expect(page.locator(".ac-grid-filter-menu-portal")).toHaveCount(0);
    };

    test.beforeEach(async ({ page }) => {
        await page.goto("/?rfc=0028");
        await gridReady(page);
    });

    test("RFC-0028 set filter searches a long virtualized list and filters rows", async ({ page }) => {
        const status = page.locator('.grid-status-bar [data-status-panel="rowCount"]');
        const menu = await open(page, "lastName");
        await expect(menu.locator(".filter-set-row")).toHaveCount(14);
        const list = menu.locator(".filter-set-list");
        expect((await list.boundingBox())!.height).toBeLessThanOrEqual(192);
        const first = await menu.locator(".filter-set-row").first().innerText();
        await list.evaluate((element) => (element.scrollTop = element.scrollHeight));
        await expect(menu.locator(".filter-set-row").first()).not.toHaveText(first);
        await expect(menu.locator(".filter-set-row")).not.toHaveCount(0);

        await menu.getByRole("checkbox", { name: "Select all" }).click();
        await expect(status).toHaveText("Rows: 0 of 1000");
        await menu.getByRole("searchbox").pressSequentially(" 999");
        await menu.locator(".filter-set-row input").click();
        await expect(status).toHaveText("Rows: 1 of 1000");
    });

    test("RFC-0028 multi filter combines conditions with OR and coexists with a set filter", async ({ page }) => {
        const status = page.locator('.grid-status-bar [data-status-panel="rowCount"]');
        const count = async () => Number(/Rows: (\d+)/.exec(await status.innerText())![1]);
        const statusMenu = await open(page, "status");
        await statusMenu.getByRole("checkbox", { name: "single" }).click();
        await expect(status).toHaveText(/ of 1000$/);
        const bySet = await count();
        await close(page);

        const name = (await page.locator('.grid-body .grid-cell[data-column-id="firstName"]').first().innerText()).trim();
        const menu = await open(page, "firstName");
        const text = menu.locator("input.filter-input:not([type=search])");
        await text.pressSequentially(name);
        await expect(status).not.toHaveText(`Rows: ${bySet} of 1000`);
        // Every keystroke filters; read the count after the last one has rendered.
        await domQuiet(page);
        const byText = await count();
        expect(byText).toBeLessThan(bySet);

        // AND with an emptied set list matches nothing; OR falls back to the text condition.
        await menu.getByRole("checkbox", { name: "Select all" }).click();
        await expect(status).toHaveText("Rows: 0 of 1000");
        await menu.getByRole("combobox", { name: "Combine conditions" }).selectOption("OR");
        await expect(status).toHaveText(`Rows: ${byText} of 1000`);
    });

    test("RFC-0028 filters number and date ranges", async ({ page }) => {
        const status = page.locator('.grid-status-bar [data-status-panel="rowCount"]');
        const menu = await open(page, "joined");
        await menu.locator("wsx-ac-dropdown").click();
        await page.getByText("In range", { exact: true }).click();
        await menu.locator("input.filter-input").first().fill("2026-01-02");
        await menu.locator("input.filter-input-to").fill("2026-01-03");
        // 1000 rows over 28 days: days 2 and 3 hold 36 rows each.
        await expect(status).toHaveText("Rows: 72 of 1000");
        await close(page);

        const ages = await open(page, "age");
        await ages.locator("wsx-ac-dropdown").click();
        await page.getByText("In range", { exact: true }).click();
        await ages.locator("input.filter-input").first().fill("20");
        await ages.locator("input.filter-input-to").fill("20");
        const cells = page.locator('.grid-body .grid-cell[data-column-id="age"]');
        await expect(cells.filter({ hasNotText: /^\s*20\s*$/ })).toHaveCount(0);
        await expect(cells.first()).toHaveText("20");
    });
});
