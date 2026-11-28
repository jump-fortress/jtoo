<script lang="ts">
	import { BestOfs, type BestOf } from '$lib/types.svelte';
	import RadioInputs from './RadioInputs.svelte';

	// a series as a scoreboard: the left side's games won, the best of, then the right side's,
	// mirrored like the overlay. for a bracket match (MatchScore) and the TF2 scene's teams

	type Props = {
		bestOf: BestOf;
		wins: [number, number];
		// once decided, a side can't be given more games, only have them taken back
		decided: boolean;
		// what each side is called, for the boxes' labels, eg: 'player A'
		labels: [string, string];
		onbestof: (bestOf: BestOf) => void;
		onwins: (side: 0 | 1, wins: number) => void;
	};

	let { bestOf, wins, decided, labels, onbestof, onwins }: Props = $props();

	const needed = $derived(Math.ceil(bestOf / 2));
</script>

<div class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
	{@render Pips(0)}
	<div class="flex items-center gap-2">
		<span class="label">best of</span>
		<RadioInputs opts={[...BestOfs]} bind:value={() => bestOf, onbestof} />
	</div>
	{@render Pips(1)}
</div>

<!-- one box per game needed, filled from the outside in. Click a box to set the score to it,
     or the last filled box to take that game back -->
{#snippet Pips(side: 0 | 1)}
	<div class="flex gap-1.5 {side === 1 ? 'flex-row-reverse' : ''}">
		{#each { length: needed }, i (i)}
			{@const filled = i < wins[side]}
			{@const target = i + 1 == wins[side] ? i : i + 1}
			<button
				class="size-6 rounded-sm border-2 transition-colors duration-150
                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ctp-lavender
                    disabled:cursor-not-allowed disabled:opacity-40
                    {filled
					? 'border-ctp-lavender-950 bg-ctp-lavender hover:bg-ctp-lavender/80'
					: 'border-ctp-overlay0 hover:border-ctp-lavender'}"
				aria-label="{labels[side]}: {target} of {needed} won"
				aria-pressed={filled}
				disabled={decided && target > wins[side]}
				onclick={() => onwins(side, target)}
			></button>
		{/each}
	</div>
{/snippet}
