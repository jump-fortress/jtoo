<script lang="ts">
	import { overlay } from '$lib/storage.svelte';
	import { bracketMatchBetween, deselectMatch } from '$lib/bracket-live.svelte';
	import {
		bestOfOf,
		gameWins,
		playersOf,
		roundNameOf,
		setBestOf,
		setGameWins,
		winnerOf,
		type Slot
	} from '$lib/Bracket.svelte';
	import SeriesScore from './SeriesScore.svelte';

	// the selected players' bracket match as a scoreboard: player A's games won, the match's best
	// of, then player B's, mirrored like the match scene. Only shown when the two have a match on
	// the bracket picked in the controls

	const match = $derived(
		bracketMatchBetween(overlay.current.players[0], overlay.current.players[1])
	);
	// the bracket's slot for each side: player A may be the bracket's B
	const sides = $derived.by((): [Slot, Slot] | undefined => {
		if (!match) return undefined;
		const [A] = playersOf(match.bracket, match.id);
		return overlay.current.players[0] == A ? ['A', 'B'] : ['B', 'A'];
	});
</script>

{#if match && sides}
	{@const wins = gameWins(match.bracket, match.id)}
	{@const decided = !!winnerOf(match.bracket, match.id)}
	<div
		class="mb-3 flex flex-col items-center gap-1.5 rounded-sm bg-obs-padding/40 px-3 py-2"
		role="group"
		aria-label="match score"
	>
		<!-- the title centred, with deselect at the end of its row -->
		<div class="relative flex w-full justify-center">
			<span class="text-sm text-ctp-subtext0">
				{[roundNameOf(match.bracket, match.id), match.bracket.name].filter(Boolean).join(' · ')}
			</span>
			<button
				class="absolute top-0 right-0 button-link text-sm"
				title="stop showing this match's score and live status, until it's made live again or its next race starts"
				onclick={() => deselectMatch(match.bracket, match.id)}>deselect</button
			>
		</div>
		<SeriesScore
			bestOf={bestOfOf(match.bracket, match.id)}
			wins={[wins[sides[0]], wins[sides[1]]]}
			{decided}
			labels={['player A games', 'player B games']}
			onbestof={(n) => setBestOf(match.bracket, match.id, n)}
			onwins={(side, n) => setGameWins(match.bracket, match.id, sides[side], n)}
		/>
	</div>
{/if}
