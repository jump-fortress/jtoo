<script lang="ts">
	import { loadRtdServers, rtdServers } from '$lib/game-server.svelte';
	import { settings } from '$lib/storage.svelte';
	import { onMount } from 'svelte';

	// which game servers RTD effects go to: every server, or the ones picked here.
	// toggle chips with tick boxes; none picked is all servers

	onMount(() => {
		if (rtdServers.list.length === 0) loadRtdServers();
	});

	const targets = $derived(settings.current.rtdTargetServers);
	// picked servers that aren't listed (renamed, or the list didn't load) stay, so they can be
	// unpicked
	const servers = $derived([
		...rtdServers.list.map((s) => ({ ...s, listed: true })),
		...targets
			.filter((t) => !rtdServers.list.some((s) => s.tag === t))
			.map((tag) => ({ tag, name: 'not in the server list', listed: false }))
	]);

	// multi-select, so not the radio options' solid lavender fill: a tick box, and a lavender
	// outline and text when picked
	const chip =
		'flex cursor-pointer items-center gap-1.5 select-none has-checked:text-ctp-lavender has-checked:ring-1 has-checked:ring-ctp-lavender has-focus-visible:outline-2 has-focus-visible:outline-ctp-lavender';

	function toggle(tag: string, checked: boolean) {
		settings.current.rtdTargetServers = checked
			? [...targets, tag]
			: targets.filter((t) => t !== tag);
	}
</script>

<fieldset class="flex flex-col gap-1">
	<legend class="mb-1 label">RTD effects go to</legend>
	<div class="button-container">
		<!-- picking 'all' clears the picked servers; it can't be unpicked on its own -->
		<label class="button {chip}">
			<input
				class="sr-only"
				type="checkbox"
				checked={targets.length === 0}
				onchange={(e) => {
					settings.current.rtdTargetServers = [];
					e.currentTarget.checked = true;
				}}
			/>
			{@render tick(targets.length === 0)}
			ALL
		</label>
		{#each servers as server (server.tag)}
			<!-- unpicking the last picked server leaves none picked, which is all servers -->
			<label
				class="button {chip} {settings.current.monoFont}
					{server.listed ? '' : 'has-checked:text-ctp-yellow has-checked:ring-ctp-yellow'}"
				title={server.name}
			>
				<input
					class="sr-only"
					type="checkbox"
					checked={targets.includes(server.tag)}
					onchange={(e) => toggle(server.tag, e.currentTarget.checked)}
				/>
				{@render tick(targets.includes(server.tag))}
				{server.tag}{server.listed ? '' : ' ⚠'}
			</label>
		{/each}
	</div>
	{#if rtdServers.loading}
		<span class="text-ctp-overlay2">fetching servers…</span>
	{:else if rtdServers.error}
		<span class="text-red-300">
			{rtdServers.error}
			<button class="button-link" onclick={loadRtdServers}>retry</button>
		</span>
	{:else if rtdServers.list.length === 0}
		<span class="text-ctp-overlay2">
			no servers listed
			<button class="button-link" onclick={loadRtdServers}>refresh</button>
		</span>
	{/if}
</fieldset>

{#snippet tick(checked: boolean)}
	<span
		aria-hidden="true"
		class="flex size-3 shrink-0 items-center justify-center rounded-[2px] border text-[0.6rem] leading-none
			{checked ? 'border-ctp-lavender bg-ctp-lavender text-black' : 'border-ctp-overlay1'}"
	>
		{checked ? '✓' : ''}
	</span>
{/snippet}
