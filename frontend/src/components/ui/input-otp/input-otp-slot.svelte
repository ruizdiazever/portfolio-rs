<script lang="ts">
	import { PinInput as InputOTPPrimitive } from "bits-ui";
	import { cn } from "$lib/utils.js";

	let {
		ref = $bindable(null),
		cell,
		masked = false,
		class: className,
		...restProps
	}: InputOTPPrimitive.CellProps & { masked?: boolean } = $props();
</script>

<InputOTPPrimitive.Cell
	{cell}
	bind:ref
	data-slot="input-otp-slot"
	class={cn(
		"border-input dark:bg-input/30 aria-invalid:border-destructive relative flex size-9 items-center justify-center border-y border-r text-sm text-foreground tabular-nums outline-2 -outline-offset-1 outline-transparent transition-[border-color,outline-color] duration-150 ease-out first:rounded-l-md first:border-l last:rounded-r-md data-active:z-10 data-active:outline-foreground",
		className
	)}
	{...restProps}
>
	{#if cell.char !== null}
		{#if masked}
			<span class="size-2.5 rounded-full bg-current"></span>
		{:else}
			{cell.char}
		{/if}
	{/if}
	{#if cell.hasFakeCaret}
		<span class="pointer-events-none absolute inset-0 flex items-center justify-center">
			<span class="animate-caret-blink bg-foreground h-6 w-px motion-reduce:animate-none"></span>
		</span>
	{/if}
</InputOTPPrimitive.Cell>
