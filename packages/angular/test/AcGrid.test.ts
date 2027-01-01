import "@angular/compiler";
import {
  Component,
  createComponent,
  provideExperimentalZonelessChangeDetection,
} from "@angular/core";
import { createApplication } from "@angular/platform-browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ColumnDef, GridConfiguration } from "@ac-grid/core";
import { AcGrid } from "../src/index";

interface Person {
  id: number;
  name: string;
}

type GridEl = HTMLElement & {
  data: unknown;
  columns: unknown;
  sortingConfig?: GridConfiguration<Person>["sortingConfig"];
  paginationConfig?: GridConfiguration<Person>["paginationConfig"];
  treeData?: boolean;
  getDataPath?: GridConfiguration<Person>["getDataPath"];
};

async function waitForText(el: HTMLElement, text: string, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (
      el.textContent?.includes(text) &&
      !(el as { _isRendering?: boolean })._isRendering
    ) {
      return;
    }
    await new Promise((r) => setTimeout(r, 16));
  }
  expect(el.textContent).toContain(text);
}

@Component({
  selector: "test-host",
  standalone: true,
  imports: [AcGrid],
  template: `
    @if (mounted) {
      <ac-grid [data]="data" [columns]="columns" [gridProps]="gridProps"></ac-grid>
    }
  `,
})
class TestHostComponent {
  mounted = true;
  data: Person[] = [];
  columns: ColumnDef<Person>[] = [];
  gridProps: GridConfiguration<Person> = {};
}

describe("@ac-grid/angular AcGrid mount acceptance", () => {
  let host: HTMLDivElement | null = null;

  afterEach(() => {
    host?.remove();
    host = null;
  });

  it("renders data/columns, updates props on the same element, and cleans up on unmount", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);

    const appRef = await createApplication({
      providers: [provideExperimentalZonelessChangeDetection()],
    });

    const rows1: Person[] = [{ id: 1, name: "Ada" }];
    const rows2: Person[] = [{ id: 2, name: "Grace" }];
    const cols1: ColumnDef<Person>[] = [{ accessorKey: "name", header: "Name" }];
    const cols2: ColumnDef<Person>[] = [
      { accessorKey: "name", header: "Full Name" },
    ];
    const sortingConfig = { enabled: true };
    const paginationConfig = { enabled: true, pageSize: 10 };

    const hostRef = createComponent(TestHostComponent, {
      environmentInjector: appRef.injector,
      hostElement: host,
    });
    hostRef.instance.data = rows1;
    hostRef.instance.columns = cols1;
    hostRef.instance.gridProps = { sortingConfig, paginationConfig };
    hostRef.changeDetectorRef.detectChanges();

    const el = host.querySelector("wsx-ac-grid") as GridEl | null;
    expect(el).not.toBeNull();
    expect(el!.data).toEqual(rows1);
    expect(el!.columns).toEqual(cols1);
    expect(el!.sortingConfig).toEqual(sortingConfig);
    expect(el!.paginationConfig).toEqual(paginationConfig);
    await waitForText(el!, "Name");
    await waitForText(el!, "Ada");

    // Update inputs and remove paginationConfig
    hostRef.instance.data = rows2;
    hostRef.instance.columns = cols2;
    hostRef.instance.gridProps = { sortingConfig };
    hostRef.changeDetectorRef.detectChanges();

    const elAfterUpdate = host.querySelector("wsx-ac-grid") as GridEl | null;
    expect(elAfterUpdate).toBe(el);
    expect(el!.data).toEqual(rows2);
    expect(el!.columns).toEqual(cols2);
    expect(el!.sortingConfig).toEqual(sortingConfig);
    expect(el!.paginationConfig).toBeUndefined();
    await waitForText(el!, "Full Name");
    await waitForText(el!, "Grace");

    // Unmount via Angular conditional view teardown and verify cleanup
    const removeListenerSpy = vi.spyOn(el!, "removeEventListener");
    hostRef.instance.mounted = false;
    hostRef.changeDetectorRef.detectChanges();

    expect(el!.isConnected).toBe(false);
    expect(host.querySelector("wsx-ac-grid")).toBeNull();
    const removedEvents = removeListenerSpy.mock.calls.map(([event]) => event);
    expect(removedEvents).toEqual(
      expect.arrayContaining(["copy", "paste", "keydown"]),
    );

    hostRef.destroy();
    appRef.destroy();
  });

  it("binds typed GridConfiguration<Person> with treeData before getDataPath without throwing", async () => {
    host = document.createElement("div");
    document.body.appendChild(host);

    const appRef = await createApplication({
      providers: [provideExperimentalZonelessChangeDetection()],
    });

    const rows: Person[] = [
      { id: 1, name: "Ada" },
      { id: 2, name: "Grace" },
    ];
    const cols: ColumnDef<Person>[] = [{ accessorKey: "name", header: "Name" }];
    const treeProps: GridConfiguration<Person> = {
      treeData: true,
      getDataPath: (person) => ["Root", person.name],
    };

    const hostRef = createComponent(TestHostComponent, {
      environmentInjector: appRef.injector,
      hostElement: host,
    });
    hostRef.instance.data = rows;
    hostRef.instance.columns = cols;
    hostRef.instance.gridProps = treeProps;
    hostRef.changeDetectorRef.detectChanges();

    const el = host.querySelector("wsx-ac-grid") as GridEl | null;
    expect(el).not.toBeNull();
    expect(el!.treeData).toBe(true);
    expect(el!.getDataPath).toBe(treeProps.getDataPath);
    await waitForText(el!, "Root");

    hostRef.instance.mounted = false;
    hostRef.changeDetectorRef.detectChanges();
    expect(el!.isConnected).toBe(false);

    hostRef.destroy();
    appRef.destroy();
  });
});
