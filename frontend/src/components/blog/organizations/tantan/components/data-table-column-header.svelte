<script lang="ts" module>
    type TData = unknown;
    type TValue = unknown;
</script>

<script lang="ts" generics="TData extends RowData, TValue">
    import EyeOff from "@lucide/svelte/icons/eye-off";
    import ArrowDown from "@lucide/svelte/icons/arrow-down";
    import ArrowUp from "@lucide/svelte/icons/arrow-up";
    import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
    import { MorphIcon } from "morphicons/svelte";
    import {
        ArrowDown as ArrowDownData,
        ArrowUp as ArrowUpData,
        ChevronsUpDown as ChevronsUpDownData,
    } from "lucide";
    import type { HTMLAttributes } from "svelte/elements";
    import type { Column, RowData } from "@tanstack/svelte-table";
    import type { Features } from "./features";
    import type { WithoutChildren } from "bits-ui";
    import { cn } from "$lib/utils.js";
    import * as DropdownMenu from "$lib/components/ui/dropdown-menu/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import * as m from "@paraglide/messages.js";

    type Props = HTMLAttributes<HTMLDivElement> & {
        column: Column<Features, TData, TValue>;
        title: string;
    };

    let {
        column,
        class: className,
        title,
        ...restProps
    }: WithoutChildren<Props> = $props();
</script>

{#if !column?.getCanSort()}
    <div class={className} {...restProps}>
        {title}
    </div>
{:else}
    <div class={cn("flex items-center", className)} {...restProps}>
        <DropdownMenu.Root>
            <DropdownMenu.Trigger>
                {#snippet child({ props })}
                    <Button
                        {...props}
                        variant="ghost"
                        size="sm"
                        class="data-[state=open]:bg-accent -ml-3 h-8"
                    >
                        <span>
                            {title}
                        </span>
                        <MorphIcon
                            icon={column.getIsSorted() === "desc"
                                ? ArrowDownData
                                : column.getIsSorted() === "asc"
                                  ? ArrowUpData
                                  : ChevronsUpDownData}
                            size={16}
                            strokeWidth={1.8}
                            reducedMotion="user"
                            data-sort-morph
                        />
                    </Button>
                {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="start">
                <DropdownMenu.Item onclick={() => column.toggleSorting(false)}>
                    <ArrowUp class="text-muted-foreground/70 mr-2 size-3.5" aria-hidden="true" />
                    {m.sortAscending()}
                </DropdownMenu.Item>
                <DropdownMenu.Item onclick={() => column.toggleSorting(true)}>
                    <ArrowDown class="text-muted-foreground/70 mr-2 size-3.5" aria-hidden="true" />
                    {m.sortDescending()}
                </DropdownMenu.Item>
                <DropdownMenu.Separator />
                <DropdownMenu.Item
                    onclick={() => column.toggleVisibility(false)}
                >
                    <EyeOff class="text-muted-foreground/70 mr-2 size-3.5" aria-hidden="true" />
                    {m.hideColumn()}
                </DropdownMenu.Item>
            </DropdownMenu.Content>
        </DropdownMenu.Root>
    </div>
{/if}
