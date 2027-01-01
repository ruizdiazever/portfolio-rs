<script lang="ts">
    import { onMount } from "svelte";
    import { Button } from "$lib/components/ui/button/index.js";
    import * as InputOTP from "$lib/components/ui/input-otp/index.js";
    import { postPin, type UnlockResult } from "$lib/common/postPin";
    import { PIN_LENGTH } from "$lib/common/pin";
    import Loader from "@lucide/svelte/icons/loader";
    import * as m from "@paraglide/messages.js";

    let { action }: { action: string } = $props();

    let value = $state("");
    let problem = $state<Exclude<UnlockResult, "open"> | "incomplete" | null>(null);
    let checking = $state(false);
    let previous = "";
    let input = $state<HTMLInputElement | null>(null);

    const MESSAGES = {
        incomplete: m.protectedIncomplete,
        wrong: m.protectedWrong,
        limited: m.protectedLimited,
        failed: m.protectedFailed,
    };
    const invalid = $derived(problem === "wrong" || problem === "incomplete");
    const HALF = PIN_LENGTH / 2;

    const digits = (text: string) => text.normalize("NFKC").replace(/\D/g, "");

    onMount(() => {
        // Touch devices would open the keyboard over the page.
        if (document.activeElement === document.body && matchMedia("(pointer: fine)").matches) input?.focus();
    });

    async function submit() {
        if (checking) return;
        if (value.length < PIN_LENGTH) {
            problem = "incomplete";
            input?.focus();
            return;
        }
        checking = true;
        problem = null;
        const result = await postPin(action, value);
        if (result === "open") {
            window.location.reload();
            return;
        }
        checking = false;
        problem = result;
        if (result === "wrong") {
            value = previous = "";
            input?.focus();
        }
    }
</script>

<form
    class="w-full max-w-xs space-y-3 pt-2"
    aria-busy={checking}
    onsubmit={(event) => {
        event.preventDefault();
        submit();
    }}
>
    <label for="pin" class="block text-sm font-medium text-foreground">{m.protectedPin()}</label>
    <!-- The field has no name, so a submit before hydration cannot put the PIN in the address. -->
    <InputOTP.Root
        inputId="pin"
        bind:value
        bind:inputRef={input}
        maxlength={PIN_LENGTH}
        type="password"
        autocomplete="off"
        pushPasswordManagerStrategy="none"
        readonly={checking}
        aria-invalid={invalid ? "true" : undefined}
        aria-describedby="pin-status"
        pasteTransformer={digits}
        oninput={(event: Event & { currentTarget: HTMLInputElement }) => {
            // Number pads can still send "." or "-", and the field would reject every digit after it.
            const clean = digits(event.currentTarget.value);
            if (clean !== event.currentTarget.value) event.currentTarget.value = clean;
        }}
        onValueChange={(next) => {
            // The component repeats its input event after a change, so compare before clearing the message.
            if (next && next !== previous) problem = null;
            previous = next;
        }}
        onComplete={submit}
    >
        {#snippet children({ cells })}
            {#each [cells.slice(0, HALF), cells.slice(HALF)] as group, half (half)}
                {#if half > 0}<InputOTP.Separator />{/if}
                <InputOTP.Group class="min-w-0 flex-1" aria-hidden="true">
                    {#each group as cell, index (index)}
                        <!-- Like a phone: only the digit just typed is readable. -->
                        <InputOTP.Slot
                            {cell}
                            masked={checking || half * HALF + index !== value.length - 1}
                            aria-invalid={invalid ? "true" : undefined}
                            class="h-14 w-auto min-w-0 flex-1 text-xl font-medium"
                        />
                    {/each}
                </InputOTP.Group>
            {/each}
        {/snippet}
    </InputOTP.Root>
    <p
        id="pin-status"
        role="status"
        class={["min-h-10 text-sm text-pretty", problem ? "text-destructive" : "text-muted-foreground"]}
    >
        {problem ? MESSAGES[problem]() : m.protectedHint()}
    </p>
    <Button type="submit" size="lg" class="h-10 w-full cursor-pointer" aria-disabled={checking}>
        {#if checking}
            <Loader class="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {m.protectedChecking()}
        {:else}
            {m.protectedOpen()}
        {/if}
    </Button>
    <noscript>
        <p class="text-sm text-muted-foreground">{m.protectedNoScript()}</p>
    </noscript>
</form>
