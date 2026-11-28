<script lang="ts">
	import { overlay } from '$lib/storage.svelte';
	import type { BestOf, TF2Match } from '$lib/types.svelte';
	import Group from './Group.svelte';
	import ConfirmButton from './ConfirmButton.svelte';
	import SeriesScore from './SeriesScore.svelte';

	// the TF2 scene's banner: its teams' names, maps won over the best of, and the current map's
	// score, laid out left and right as the banner shows them

	const match = $derived(overlay.current.tf2Match);
	const needed = $derived(Math.ceil(match.bestOf / 2));
	const sideLabels = ['left team', 'right team'] as const;

	// one write per change, so the overlay gets the whole match at once
	function update(patch: Partial<TF2Match>) {
		overlay.current.tf2Match = { ...overlay.current.tf2Match, ...patch };
	}

	function withSide(pair: [number, number], side: 0 | 1, value: number): [number, number] {
		return side === 0 ? [value, pair[1]] : [pair[0], value];
	}

	// a shorter best of takes back maps past what it needs
	function setBestOf(bestOf: BestOf) {
		const cap = Math.ceil(bestOf / 2);
		update({ bestOf, maps: [Math.min(match.maps[0], cap), Math.min(match.maps[1], cap)] });
	}

	function setTeam(side: 0 | 1, name: string) {
		update({ teams: side === 0 ? [name, match.teams[1]] : [match.teams[0], name] });
	}

	// for when the teams change ends between maps
	function swapSides() {
		update({
			teams: [match.teams[1], match.teams[0]],
			maps: [match.maps[1], match.maps[0]],
			scores: [match.scores[1], match.scores[0]]
		});
	}
</script>

<Group label="teams">
	{#snippet action()}
		<button
			type="button"
			class="button-link"
			title="swap the teams' names, maps and scores between the banner's sides"
			onclick={swapSides}>swap sides</button
		>
		<ConfirmButton
			title="set both teams' maps and scores to 0, keeping their names"
			onconfirm={() => update({ maps: [0, 0], scores: [0, 0] })}>reset score</ConfirmButton
		>
	{/snippet}

	<!-- maps won and the best of, as the bracket's match score shows a series -->
	<div
		class="mb-3 flex flex-col items-center gap-1.5 rounded-sm bg-obs-padding/40 px-3 py-2"
		role="group"
		aria-label="maps won"
	>
		<span class="text-sm text-ctp-subtext0">maps won</span>
		<SeriesScore
			bestOf={match.bestOf}
			wins={match.maps}
			decided={match.maps.some((won) => won >= needed)}
			labels={['left team maps', 'right team maps']}
			onbestof={setBestOf}
			onwins={(side, won) => update({ maps: withSide(match.maps, side, won) })}
		/>
	</div>

	<!-- two equal columns, mirrored like the banner -->
	<div class="grid grid-cols-2 gap-x-6">
		{@render Team(0)}
		{@render Team(1)}
	</div>
</Group>

<!-- MARK: Team -->
{#snippet Team(side: 0 | 1)}
	{@const score = match.scores[side]}
	<div class="flex min-w-0 flex-col gap-2 {side === 1 ? 'items-end' : 'items-start'}">
		<input
			class="w-full input {side === 1 ? 'text-right' : ''}"
			placeholder={side === 0 ? 'BLU' : 'RED'}
			aria-label="{sideLabels[side]} name"
			bind:value={() => match.teams[side], (name) => setTeam(side, name)}
		/>
		<!-- the current map's score: minus on the outside, plus by the middle, like the banner -->
		<div
			class="flex items-center gap-2 {side === 1 ? 'flex-row-reverse' : ''}"
			role="group"
			aria-label="{sideLabels[side]} score"
		>
			<button
				type="button"
				class="size-8 button text-lg leading-none disabled:cursor-not-allowed disabled:opacity-40"
				aria-label="{sideLabels[side]} score down"
				disabled={score <= 0}
				onclick={() => update({ scores: withSide(match.scores, side, score - 1) })}>−</button
			>
			<span class="min-w-[2ch] text-center text-2xl font-bold tabular-nums" aria-live="polite"
				>{score}</span
			>
			<button
				type="button"
				class="size-8 button text-lg leading-none"
				aria-label="{sideLabels[side]} score up"
				onclick={() => update({ scores: withSide(match.scores, side, score + 1) })}>+</button
			>
		</div>
	</div>
{/snippet}
