import { useState } from "react";
import type { ColumnDef, GridConfiguration } from "@ac-grid/core";
import { AcGrid } from "@ac-grid/react";

interface MemberRow {
    id: number;
    name: string;
    role: string;
}

const INITIAL_ROWS: MemberRow[] = [
    { id: 1, name: "Ada Lovelace", role: "Architect" },
    { id: 2, name: "Alan Turing", role: "Analyst" },
];

const UPDATED_ROWS: MemberRow[] = [
    { id: 3, name: "Grace Hopper", role: "Compiler Lead" },
    { id: 4, name: "Linus Torvalds", role: "Maintainer" },
];

const INITIAL_COLUMNS: ColumnDef<MemberRow>[] = [
    { accessorKey: "name", id: "name", header: "Name", size: 180 },
    { accessorKey: "role", id: "role", header: "Role", size: 160 },
];

const UPDATED_COLUMNS: ColumnDef<MemberRow>[] = [
    { accessorKey: "name", id: "name", header: "Full Name", size: 180 },
    { accessorKey: "role", id: "role", header: "Role", size: 160 },
];

const INITIAL_GRID_PROPS: GridConfiguration<MemberRow> = {
    sortingConfig: { enabled: true },
    paginationConfig: { enabled: true, pageSize: 10 },
};

const UPDATED_GRID_PROPS: GridConfiguration<MemberRow> = {
    sortingConfig: { enabled: true },
};

export function FrameworkBindingDemo() {
    const [updated, setUpdated] = useState(false);

    return (
        <div className="demo-framework-bindings" data-testid="framework-binding-demo">
            <div style={{ marginBottom: 8 }}>
                <button
                    type="button"
                    className="demo-btn"
                    data-testid="framework-update-props"
                    onClick={() => setUpdated(true)}
                >
                    Update adapter props
                </button>
            </div>
            <div className="demo-grid-host">
                <AcGrid
                    data={updated ? UPDATED_ROWS : INITIAL_ROWS}
                    columns={updated ? UPDATED_COLUMNS : INITIAL_COLUMNS}
                    gridProps={updated ? UPDATED_GRID_PROPS : INITIAL_GRID_PROPS}
                />
            </div>
        </div>
    );
}
