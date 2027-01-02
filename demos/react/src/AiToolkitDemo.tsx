import { useState } from "react";
import { applyGridSuggestion, askGrid, type AiProvider, type AiRequest } from "@ac-grid/core/ai";

import type { GridHostElement } from "./rfcValidationDemos";

// A fixed stand-in for the host's model call, so the page is deterministic and offline.
const RESPONSES: Record<string, unknown> = {
    "oldest over 30": {
        sorting: [{ id: "age", desc: true }],
        columnFilters: { age: { operator: "greaterThan", value: "30" } },
    },
    "show salaries": { sorting: [{ id: "salary", desc: true }] },
};

export function AiToolkitDemo({ getGrid }: { getGrid: () => GridHostElement | null }) {
    const [request, setRequest] = useState<AiRequest>();
    const [status, setStatus] = useState("idle");

    const ask = async (question: string) => {
        const grid = getGrid();
        if (!grid) return;
        const provider: AiProvider = async (value) => {
            setRequest(value);
            return RESPONSES[question];
        };
        try {
            applyGridSuggestion(grid, await askGrid(grid, question, provider));
            setStatus("applied");
        } catch (error) {
            setStatus((error as Error).message);
        }
    };

    return (
        <div className="demo-ai-panel" data-testid="ai-panel">
            {Object.keys(RESPONSES).map((question) => (
                <button key={question} type="button" className="demo-btn" onClick={() => void ask(question)}>
                    {question}
                </button>
            ))}
            <output data-testid="ai-status">{status}</output>
            {/* Fixed height: a grid resized here is mid-render, and drops the repaint for the next setState. */}
            <pre data-testid="ai-request" style={{ height: "4em", margin: "4px 0", overflow: "auto" }}>
                {request && JSON.stringify(request)}
            </pre>
        </div>
    );
}
