import React, {
  useMemo,
  useRef,
  useState,
  useCallback,
  useEffect,
} from "react";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import sampleData from "./data";

export default function App() {
  const gridRef = useRef(null);
  const [quickFilter, setQuickFilter] = useState("");
  const [unusedState, setUnusedState] = useState("");
  const columnDefs = useMemo(
    () => [
      {
        field: "id",
        headerName: "ID",
        width: 90,
        checkboxSelection: true,
        headerCheckboxSelection: true,
      },
      { field: "firstName", headerName: "First Name", flex: 1, minWidth: 120 },
      { field: "lastName", headerName: "Last Name", flex: 1, minWidth: 120 },
      { field: "email", headerName: "Email", flex: 1.2 },
      { field: "department", headerName: "Department", width: 150 },
      { field: "position", headerName: "Position", flex: 1 },
      { field: "location", headerName: "Location", width: 130 },
      { field: "age", headerName: "Age", width: 90 },
      {
        field: "salary",
        headerName: "Salary",
        valueFormatter: (params) =>
          params.value != null ? `$${params.value.toLocaleString()}` : "",
        width: 130,
      },
      {
        field: "hireDate",
        headerName: "Hire Date",
        width: 120,
        valueFormatter: (params) =>
          params.value ? new Date(params.value).toLocaleDateString() : "",
      },
      {
        field: "performanceRating",
        headerName: "Rating",
        width: 110,
        valueFormatter: (params) =>
          params.value != null ? params.value.toFixed(1) : "",
      },
      { field: "projectsCompleted", headerName: "Projects", width: 110 },
      {
        field: "isActive",
        headerName: "Active",
        width: 100,
        valueFormatter: (params) => (params.value ? "Active" : "Inactive"),
      },
      {
        field: "skills",
        headerName: "Skills",
        flex: 1.5,
        valueGetter: (params) =>
          params.data && params.data.skills
            ? params.data.skills.join(", ")
            : "",
      },
      { field: "manager", headerName: "Manager", width: 160 },
    ],
    [],
  );

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      floatingFilter: true,
    }),
    [],
  );

  const onExportCsv = useCallback(() => {
    gridRef.current.api.exportDataAsCsv({ fileName: "ag-grid-data.csv" });
  }, []);

  const onGridReady = useCallback((params) => {
    // size columns after a short delay so layout settles (helps on HMR/refresh)
    setTimeout(() => {
      try {
        params.api.sizeColumnsToFit();
      } catch (e) {
        /* ignore */
      }
    }, 120);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (gridRef.current && gridRef.current.api) {
        try {
          gridRef.current.api.sizeColumnsToFit();
        } catch (e) {
          /* ignore */
        }
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="app-shell">
      <header className="header">
        <h1>Team Directory — AG Grid Dashboard</h1>
        <p className="subtitle">
          Client-side grid with sorting, filtering, column tool panel, and CSV
          export.
        </p>
      </header>

      <section className="controls">
        <div className="left-controls">
          <input
            type="text"
            placeholder="Quick filter (search all columns)"
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
            className="quick-filter"
          />
          <button
            onClick={() => gridRef.current.api.sizeColumnsToFit()}
            className="btn"
          >
            Fit Columns
          </button>
          <button onClick={onExportCsv} className="btn primary">
            Export CSV
          </button>
        </div>
        <div className="right-controls">
          <label className="small">Total employees: {sampleData.length}</label>
        </div>
      </section>

      <div className="ag-theme-alpine grid-wrapper">
        <AgGridReact
          ref={gridRef}
          onGridReady={onGridReady}
          rowData={sampleData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          animateRows={true}
          rowSelection={"multiple"}
          pagination={true}
          paginationPageSize={10}
          sideBar={true}
          suppressDragLeaveHidesColumns={true}
          quickFilterText={quickFilter}
          rowClassRules={{
            "row-inactive": (params) =>
              params.data && params.data.isActive === false,
          }}
        />
      </div>

      <footer className="footer">
        <small>Built with AG Grid Community • Client-side rendering</small>
      </footer>
    </div>
  );
}
