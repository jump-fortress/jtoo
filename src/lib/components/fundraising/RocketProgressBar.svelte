<script lang="ts" module>
	import { cubicOut } from 'svelte/easing';

	// how the bar fills in when it appears, shared so values shown beside it can fill in step
	export const FILL_IN = { duration: 3500, easing: cubicOut };
</script>

<script lang="ts">
	import type { DonationsOverview } from '$lib/types.svelte';
	import { onDestroy, onMount, untrack } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { getFiltersStyle } from '$lib/filters.svelte';
	import rocketSparks from '$lib/assets/rocket-sparks.gif';
	import rocketProjectile from '$lib/assets/rocket-projectile.png';
	import smoke from '$lib/assets/smoke.png';
	import explosion from '$lib/assets/explosion.gif';
	import { sleep } from '$lib/util';
	import { fundraisingState } from '$lib/storage.svelte';

	// the rocket bar: fills to the event's goal, then to every further 1000, flipping direction
	// and setting off an explosion each time it fills. its progress lives in fundraisingState,
	// so every scene showing it picks up where the last one left off. with extendGoal off it stays
	// full once the event's goal is reached, while the saved progress still moves on
	type Props = { overview: DonationsOverview; extendGoal?: boolean; class?: string };
	let { overview, extendGoal = true, class: className = '' }: Props = $props();

	// how much further each goal after the event's own is
	const STAGE_GOAL = 1000;
	const emptyImage = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
	let advancingProgressBar = false;
	let destroyed = false;
	let explosionLeft: HTMLImageElement | undefined = $state();
	let explosionRight: HTMLImageElement | undefined = $state();

	onDestroy(() => (destroyed = true));

	// the bar fills from empty up to its progress each time it appears, eg: on a scene change.
	// it scales what's shown, not the saved progress, so donations keep advancing it meanwhile
	const intro = new Tween(0, FILL_IN);
	onMount(() => {
		intro.target = 1;
	});

	const currentGoal = $derived(fundraisingState.current.stage === 0 ? overview.goal : STAGE_GOAL);
	const goalPercentage = $derived(
		(fundraisingState.current.progressBar.raised / currentGoal) * 100
	);
	const isStageEven = $derived(fundraisingState.current.stage % 2 === 0);
	const full = $derived(!extendGoal && fundraisingState.current.stage > 0);
	const shownPercentage = $derived(full ? 100 : goalPercentage % 100);

	// runs on new overviews only, not on every step of the loop it starts
	$effect(() => {
		const { goal, raised } = overview;
		untrack(() => {
			if (goal) syncGoal(goal);
			if (raised > fundraisingState.current.progressBar.sumRaised) {
				advanceProgressBar();
			}
		});
	});

	/**
	 * Moves the saved progress onto the event's goal when it's first known, or changed on DWB:
	 * what's been raised is kept, but its stage and place in the bar depend on the goal.
	 */
	function syncGoal(goal: number) {
		const { sumGoal, stage: savedStage, progressBar } = fundraisingState.current;
		// the event's goal the saved progress is for: each stage since has added to it
		if (sumGoal - savedStage * STAGE_GOAL === goal) return;

		const { sumRaised } = progressBar;
		const pastGoal = sumRaised - goal;
		const stage = pastGoal < 0 ? 0 : Math.floor(pastGoal / STAGE_GOAL) + 1;
		// saved in one go, so other pages never see the new goal with the old progress
		fundraisingState.current = {
			...fundraisingState.current,
			stage,
			animationStage: stage,
			sumGoal: goal + stage * STAGE_GOAL,
			progressBar: { sumRaised, raised: pastGoal < 0 ? sumRaised : pastGoal % STAGE_GOAL }
		};
	}

	async function advanceProgressBar() {
		if (advancingProgressBar) return;

		advancingProgressBar = true;
		// a remounted bar runs its own loop, carrying on from the saved progress
		while (!destroyed && fundraisingState.current.progressBar.sumRaised < overview.raised) {
			fundraisingState.current.progressBar.sumRaised++;
			fundraisingState.current.progressBar.raised++;
			if (goalPercentage === 100) {
				// a bar that's already full has nothing more to set off
				if (!full) {
					if (explosionLeft) explosionLeft.src = emptyImage;
					if (explosionRight) explosionRight.src = emptyImage;
					const exploding = isStageEven ? explosionRight : explosionLeft;
					if (exploding) exploding.src = explosion;
				}

				fundraisingState.current.stage++;
				fundraisingState.current.animationStage = fundraisingState.current.stage;
				fundraisingState.current.sumGoal += currentGoal;
				fundraisingState.current.progressBar.raised = 0;
			}

			await sleep(10);
		}

		advancingProgressBar = false;
	}
</script>

<div class="relative h-6 w-full {className}">
	<!-- the track, on its own layer so the theme's filter doesn't recolour the smoke and rocket -->
	<div
		class="absolute inset-0 rounded-md bg-ctp-lavender/20"
		style:filter={getFiltersStyle()}
	></div>
	<div
		class="relative h-full w-full overflow-hidden rounded-md
        {full || isStageEven ? '' : 'rotate-y-180'}"
	>
		<div
			style="width: {shownPercentage * intro.current}%"
			class="flex h-full justify-end overflow-hidden"
		>
			<div
				style="background-image: url('{smoke}')"
				class="h-full min-w-0 grow bg-size-[auto_100%] bg-left bg-repeat-x"
			></div>
			<div class="relative aspect-[21/9] h-full shrink-0">
				<img
					src={rocketProjectile}
					alt="rocket-projectile"
					class="absolute top-[50%] right-0 h-1/2 translate-y-[-50%]"
				/>
				<img src={rocketSparks} alt="rocket-trail" class="absolute -left-[16%] h-full" />
			</div>
		</div>
	</div>
	<img
		bind:this={explosionLeft}
		class="absolute -top-[125%] left-0 aspect-[1/1] h-[300%] rotate-y-180"
		src={emptyImage}
		alt="explosion"
	/>
	<img
		bind:this={explosionRight}
		class="absolute -top-[125%] right-0 aspect-[1/1] h-[300%]"
		src={emptyImage}
		alt="explosion"
	/>
</div>
