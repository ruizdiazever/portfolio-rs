<script lang="ts" module>
  type TData = unknown;
</script>

<script lang="ts" generics="TData extends RowData">
  import {
    type ColumnDef,
    type ColumnFiltersState,
    type ColumnVisibilityState,
    type PaginationState,
    type RowData,
    type RowSelectionState,
    type SortingState,
    FlexRender,
    createTable,
    createTableState,
  } from "@tanstack/svelte-table";
  import { features, type Features } from "./features";
  import DataTableToolbar from "./data-table-toolbar.svelte";
  import DataTablePagination from "./data-table-pagination.svelte";
  import * as Table from "$lib/components/ui/table/index.js";
  import * as m from "@paraglide/messages.js";

  let {
    columns,
    data,
  }: { columns: ColumnDef<Features, TData>[]; data: TData[] } = $props();

  const [rowSelection, setRowSelection] = createTableState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = createTableState<ColumnVisibilityState>({
    country: true,
    founded: true,
  });
  const [columnFilters, setColumnFilters] = createTableState<ColumnFiltersState>([]);
  const [sorting, setSorting] = createTableState<SortingState>([]);
  const [pagination, setPagination] = createTableState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const table = createTable({
    features,
    get data() {
      return data;
    },
    get columns() {
      return columns;
    },
    state: {
      get sorting() {
        return sorting();
      },
      get columnVisibility() {
        return columnVisibility();
      },
      get rowSelection() {
        return rowSelection();
      },
      get columnFilters() {
        return columnFilters();
      },
      get pagination() {
        return pagination();
      },
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
  });
</script>

<div class="space-y-4 text-xs">
  <DataTableToolbar {table} />
  <div class="bg-card rounded-md border max-w-full overflow-x-auto">
    <Table.Root>
      <Table.Header>
        {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
          <Table.Row>
            {#each headerGroup.headers as header (header.id)}
                <Table.Head colspan={header.colSpan} class={header.column.id === 'country' || header.column.id === 'founded' ? 'hidden md:table-cell' : ''}>
                {#if !header.isPlaceholder}
                  <FlexRender {header} />
                {/if}
              </Table.Head>
            {/each}
          </Table.Row>
        {/each}
      </Table.Header>
      <Table.Body>
        {#each table.getRowModel().rows as row (row.id)}
          <Table.Row data-state={row.getIsSelected() && "selected"}>
            {#each row.getVisibleCells() as cell (cell.id)}
              <Table.Cell class={cell.column.id === 'country' || cell.column.id === 'founded' ? 'hidden md:table-cell' : ''}>
                <FlexRender {cell} />
              </Table.Cell>
            {/each}
          </Table.Row>
        {:else}
          <Table.Row>
            <Table.Cell colspan={columns.length} class="h-24 text-center">
              No results.
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  </div>
  <DataTablePagination {table} />
</div>
