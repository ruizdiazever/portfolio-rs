<script lang="ts">
    import * as Table from "$lib/components/ui/table/index.js";
    import { iconData } from "./tantan/data/data";
    import * as m from "@paraglide/messages.js";
</script>

<h2 id="icon">
    <a href="#icon">{m.meaningOfIcons()}</a>
</h2>

<div class="table-scroll">
<Table.Root>
    <Table.Header>
        <Table.Row>
            <Table.Head>{m.icon()}</Table.Head>
            <Table.Head>{m.description()}</Table.Head>
        </Table.Row>
    </Table.Header>
    <Table.Body>
        {#each iconData as { icon, color, description }}
            <Table.Row>
                <Table.Cell
                    ><svelte:component
                        this={icon}
                        class={color}
                        size={16}
                    /></Table.Cell
                >
                <Table.Cell class="whitespace-normal">{description}</Table.Cell>
            </Table.Row>
        {/each}
    </Table.Body>
</Table.Root>
</div>
