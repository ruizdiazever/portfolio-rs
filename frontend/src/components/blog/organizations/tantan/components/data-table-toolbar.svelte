<script lang="ts" module>
    type TData = unknown;
</script>

<script lang="ts" generics="TData extends RowData">
    import X from "@lucide/svelte/icons/x";
    import type { RowData, Table } from "@tanstack/svelte-table";
    import type { Features } from "./features";
    import { DataTableFacetedFilter, DataTableViewOptions } from "./index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import { Input } from "$lib/components/ui/input/index.js";
    import * as m from "@paraglide/messages.js";

    let { table }: { table: Table<Features, TData> } = $props();

    const isFiltered = $derived(table.atoms.columnFilters.get().length > 0);
</script>

<div class="flex items-center justify-between">
    <div class="flex flex-1 items-center space-x-2">
        <Input
            aria-label={m.filterByName()}
            placeholder={m.filterByName()}
            value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
            oninput={(e) => {
                table.getColumn("name")?.setFilterValue(e.currentTarget.value);
            }}
            onchange={(e) => {
                table.getColumn("name")?.setFilterValue(e.currentTarget.value);
            }}
            class="h-8 w-[150px] lg:w-[250px]"
        />
        {#if isFiltered}
            <Button
                variant="ghost"
                onclick={() => table.resetColumnFilters()}
                class="h-8 px-2 lg:px-3"
            >
                {m.reset()}
                <X />
            </Button>
        {/if}
    </div>
    <DataTableViewOptions {table} />
</div>
