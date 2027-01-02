import { describe, expect, it } from "vitest";
import {
    dateFilter,
    defaultTextFilter,
    isActiveFilter,
    numberFilter,
    resolveColumnFilter,
    toFilterCondition,
} from "../src/utils/filter-functions";

const row = (value: unknown) => ({ getValue: () => value });

describe("RFC-0028 set filter", () => {
    it("keeps only selected values, for any base filter", () => {
        const model = { type: "set", values: ["a", "1", ""] };
        expect(defaultTextFilter(row("a"), "c", model)).toBe(true);
        expect(defaultTextFilter(row("A"), "c", model)).toBe(false);
        expect(numberFilter(row(1), "c", model)).toBe(true);
        expect(dateFilter(row(null), "c", model)).toBe(true);
        expect(defaultTextFilter(row("a"), "c", { type: "set", values: [] })).toBe(false);
    });
});

describe("RFC-0028 multi filter", () => {
    const contains = (value: string) => ({ value, operator: "contains" as const });

    it("combines conditions with AND and OR", () => {
        const conditions = [contains("an"), contains("na")];
        expect(defaultTextFilter(row("anna"), "c", { type: "multi", operator: "AND", conditions })).toBe(true);
        expect(defaultTextFilter(row("ant"), "c", { type: "multi", operator: "AND", conditions })).toBe(false);
        expect(defaultTextFilter(row("ant"), "c", { type: "multi", operator: "OR", conditions })).toBe(true);
    });

    it("ignores unused conditions, so OR does not match everything", () => {
        const model = { type: "multi", operator: "OR", conditions: ["", contains("z"), ""] };
        expect(defaultTextFilter(row("abc"), "c", model)).toBe(false);
        expect(defaultTextFilter(row("abc"), "c", { type: "multi", operator: "OR", conditions: [""] })).toBe(true);
    });

    it("mixes a set filter and a text condition on a number column", () => {
        const model = { type: "multi", operator: "AND", conditions: [contains("2"), { type: "set", values: ["12"] }] };
        expect(numberFilter(row(12), "c", model)).toBe(true);
        expect(numberFilter(row(22), "c", model)).toBe(false);
    });
});

describe("RFC-0028 ranges", () => {
    const range = (value: string, valueTo: string) => ({ value, valueTo, operator: "inRange" as const });

    it("filters numbers inclusively, with open ends", () => {
        expect(numberFilter(row(10), "c", range("10", "20"))).toBe(true);
        expect(numberFilter(row(20), "c", range("10", "20"))).toBe(true);
        expect(numberFilter(row(21), "c", range("10", "20"))).toBe(false);
        expect(numberFilter(row(9), "c", range("", "20"))).toBe(true);
        expect(numberFilter(row(9), "c", range("10", ""))).toBe(false);
        expect(numberFilter(row(null), "c", range("", "20"))).toBe(false);
        expect(numberFilter(row(9), "c", range("", ""))).toBe(true);
    });

    it("filters dates inclusively and supports before / after", () => {
        const cell = row("2026-03-15T18:00:00");
        expect(dateFilter(cell, "c", range("2026-03-15", "2026-03-20"))).toBe(true);
        expect(dateFilter(cell, "c", range("", "2026-03-15"))).toBe(true);
        expect(dateFilter(cell, "c", range("2026-03-16", ""))).toBe(false);
        expect(dateFilter(cell, "c", range("", "2026-03-14"))).toBe(false);
        expect(dateFilter(cell, "c", { value: "2026-03-15", operator: "greaterThan" })).toBe(false);
        expect(dateFilter(cell, "c", { value: "2026-03-14", operator: "greaterThan" })).toBe(true);
        expect(dateFilter(cell, "c", { value: "2026-03-16", operator: "lessThan" })).toBe(true);
        expect(dateFilter(row(""), "c", range("2026-01-01", ""))).toBe(false);
    });

    it("compares millisecond timestamps by local calendar day", () => {
        const timestamp = new Date(2026, 0, 3, 12).getTime();
        for (const value of [timestamp, new Date(timestamp), "2026-01-03T12:00:00"]) {
            const cell = row(value);
            expect(dateFilter(cell, "c", { value: "2026-01-03", operator: "equals" })).toBe(true);
            expect(dateFilter(cell, "c", { value: "2026-03-01", operator: "equals" })).toBe(false);
            expect(dateFilter(cell, "c", { value: "2026-01-02", operator: "greaterThan" })).toBe(true);
            expect(dateFilter(cell, "c", { value: "2026-01-04", operator: "lessThan" })).toBe(true);
            expect(dateFilter(cell, "c", range("2026-01-02", "2026-01-04"))).toBe(true);
            expect(dateFilter(cell, "c", range("2026-01-04", "2026-01-05"))).toBe(false);
        }
    });

    it("keeps valueTo when a condition arrives as JSON", () => {
        expect(toFilterCondition(JSON.stringify(range("1", "2")), "equals")).toEqual(range("1", "2"));
    });
});

describe("RFC-0028 column filter resolution", () => {
    it("reads filter, filterType and filterParams", () => {
        const custom = () => "x";
        expect(resolveColumnFilter({})).toEqual({ kind: "text", base: "text" });
        expect(resolveColumnFilter({ filter: "agSetColumnFilter", filterType: "number" })).toEqual({ kind: "set", base: "number" });
        expect(resolveColumnFilter({ filter: "date" })).toEqual({ kind: "date", base: "date" });
        expect(resolveColumnFilter({ filter: "multi", filterParams: { filters: ["set", "number"] } })).toEqual({ kind: "multi", base: "number" });
        expect(resolveColumnFilter({ filter: "multi" })).toEqual({ kind: "multi", base: "text" });
        expect(resolveColumnFilter({ filter: custom })).toEqual({ kind: "text", base: "text", component: custom });
        expect(resolveColumnFilter({ filter: "my-filter" })).toEqual({ kind: "text", base: "text", component: "my-filter" });
        expect(resolveColumnFilter({ filter: "set", filterComponent: custom })).toEqual({ kind: "set", base: "text", component: custom });
    });

    it("knows which values filter anything", () => {
        expect([undefined, "", { value: "", operator: "contains" }, { type: "multi", operator: "AND", conditions: [""] }].map(isActiveFilter)).toEqual([false, false, false, false]);
        expect(["a", { value: "", operator: "blank" }, { type: "set", values: [] }, { value: "", valueTo: "2", operator: "inRange" }].map(isActiveFilter)).toEqual([true, true, true, true]);
    });
});

describe("RFC-0028 edge cases", () => {
    it("treats missing bounds as unused", () => {
        expect(isActiveFilter({ operator: "inRange" })).toBe(false);
        expect(dateFilter(row("2026-01-01"), "c", { value: "", valueTo: "", operator: "inRange" })).toBe(true);
    });
});
