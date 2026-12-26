<script lang="ts" module>
    type TData = unknown;
</script>

<script lang="ts" generics="TData extends RowData">
    import ChevronRight from "@lucide/svelte/icons/chevron-right";
    import ChevronLeft from "@lucide/svelte/icons/chevron-left";
    import ChevronsRight from "@lucide/svelte/icons/chevrons-right";
    import ChevronsLeft from "@lucide/svelte/icons/chevrons-left";
    import type { RowData, Table } from "@tanstack/svelte-table";
    import type { Features } from "./features";
    import * as Select from "$lib/components/ui/select/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import * as m from "@paraglide/messages.js";

    let { table }: { table: Table<Features, TData> } = $props();
    let currentPage = $derived(table.atoms.pagination.get().pageIndex + 1);
    let totalPages = $derived(table.getPageCount());
</script>

<div
    class="flex space-x-6 lg:space-x-8 items-center justify-between mx-auto text-sm w-full px-3"
>
    <div class="md:flex items-center space-x-2 hidden">
        <p>{m.rowsPerPage()}</p>
        <Select.Root
            allowDeselect={false}
            type="single"
            value={`${table.atoms.pagination.get().pageSize}`}
            onValueChange={(value) => {
                table.setPageSize(Number(value));
            }}
        >
            <Select.Trigger class="h-8 w-[70px]" aria-label={m.rowsPerPage()}>
                {String(table.atoms.pagination.get().pageSize)}
            </Select.Trigger>
            <Select.Content side="top">
                {#each [10, 20, 30, 40, 50] as pageSize (pageSize)}
                    <Select.Item value={`${pageSize}`}>
                        {pageSize}
                    </Select.Item>
                {/each}
            </Select.Content>
        </Select.Root>
    </div>
    <div
        class="flex w-fit items-center justify-center"
        style="margin-left: 0px;"
    >
        {m.pageIndicator({ currentPage, totalPages })}
    </div>
    <div class="flex items-center space-x-2">
        <Button
            variant="outline"
            class="hidden size-8 p-0 lg:flex"
            onclick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
        >
            <span class="sr-only">{m.firstPage()}</span>
            <ChevronsLeft />
        </Button>
        <Button
            variant="outline"
            class="size-8 p-0"
            onclick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
        >
            <span class="sr-only">{m.previousPage()}</span>
            <ChevronLeft />
        </Button>
        <Button
            variant="outline"
            class="size-8 p-0"
            onclick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
        >
            <span class="sr-only">{m.nextPage()}</span>
            <ChevronRight />
        </Button>
        <Button
            variant="outline"
            class="hidden size-8 p-0 lg:flex"
            onclick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
        >
            <span class="sr-only">{m.lastPage()}</span>
            <ChevronsRight />
        </Button>
    </div>
</div>
