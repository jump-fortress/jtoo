<script lang="ts">
	import { getFiltersStyle } from '$lib/filters.svelte';
	import { overlay, settings } from '$lib/storage.svelte';
	import { fade } from 'svelte/transition';
	import { fitText } from '$lib/fit-text';

	// a compact banner over a TF2 game, the in-game timer's height, in the match scene's top bar
	// style: each team's score on the outside, then its name, then its maps won next to the timer,
	// which shows through a gap in the middle

	const match = $derived(overlay.current.tf2Match);
	const needed = $derived(Math.ceil(match.bestOf / 2));
	// a team without a name is shown by its default side's colour
	const fallbackNames = ['BLU', 'RED'] as const;

	// the name's size, in px for fitText (tailwind's text-4xl down to text-2xl at a 16px rem)
	const NAME_MAX_PX = 36;
	const NAME_MIN_PX = 24;

	// the bar is the HUD timer box's height: 198 x 56px at 1080p, centred, the size the overlay's
	// browser source is. the scores' squares sit either side of it, and the bar's gap is the three
	// together, so they draw the timer's black themselves rather than doubling it on the bar's.
	// each half is the bar's width beside the timer
	const NOTCH_CLIP =
		'polygon(0 0, calc(50% - 155px) 0, calc(50% - 155px) 100%, calc(50% + 155px) 100%, calc(50% + 155px) 0, 100% 0, 100% 100%, 0 100%)';

	// the dual pov match scene's gradient, with its black middle darkened to the HUD timer box's
	// rgba(0, 0, 0, 220) and held across the gap, so the bar runs into the scores and timer
	// seamlessly
	const TIMER_BLACK = 'rgb(0 0 0 / 0.863)';
	// the team colours are the HUD's own BLU and RED (its player panels'), much stronger than the
	// match scene's 35%, as they're who's who in TF2
	const HUD_BLU = 'rgb(86 146 192)';
	const HUD_RED = 'rgb(210 71 69)';
	// the HUD's text colour, TF2's off-white: the names
	const HUD_TEXT = 'rgb(236 227 203)';
	// the HUD's text drop shadow: hard, 2px right and down, half black
	const HUD_SHADOW = '2px 2px 0 rgb(0 0 0 / 0.5)';
	// each team's score and won maps' pips are its colour; lavender, like the rest of the theme, when the team colours
	// are off. the hue and saturation filters only apply to the lavender: they'd make the HUD's
	// colours not match it
	const teamAccent = (side: 0 | 1) =>
		settings.current.enableTeamColors
			? side === 0
				? HUD_BLU
				: HUD_RED
			: 'var(--catppuccin-color-lavender)';
	const accentFilter = $derived(settings.current.enableTeamColors ? undefined : getFiltersStyle());
	const TEAM_COLOR_PERCENT = 80;
	const teamColor = (color: string) =>
		`color-mix(in oklab, ${color} ${TEAM_COLOR_PERCENT}%, transparent)`;
	// the underline is the HUD's colours at full strength, blending from one to the other under
	// the scores and timer
	const underlineGradient = `linear-gradient(to right, ${HUD_BLU} calc(50% - 155px), ${HUD_RED} calc(50% + 155px))`;
	const barGradient = (left: string, right: string) =>
		`linear-gradient(to right, ${teamColor(left)}, ${TIMER_BLACK} calc(50% - 155px), ${TIMER_BLACK} calc(50% + 155px), ${teamColor(right)})`;
</script>

<!-- MARK: top bar -->
<div class="relative z-20 flex h-14 w-full justify-between">
	<!-- background, with the timer's gap cut out of it -->
	<div class="absolute inset-0" style:clip-path={NOTCH_CLIP}>
		{#if settings.current.enableGradient}
			{#if settings.current.enableTeamColors}
				<div class="size-full" style:background={barGradient(HUD_BLU, HUD_RED)}></div>
			{:else}
				<div
					class="size-full"
					style:background={barGradient(
						'var(--catppuccin-color-lavender)',
						'var(--catppuccin-color-lavender)'
					)}
					style:filter={getFiltersStyle()}
				></div>
			{/if}
		{:else}
			<!-- no gradient: the timer's black throughout -->
			<div class="size-full" style:background={TIMER_BLACK}></div>
		{/if}
	</div>
	{@render Team(0)}
	{@render Team(1)}
</div>
<!-- the bar's underline: the team colours, blending across the timer like the bar; lavender,
     like the other scenes, when the team colours are off -->
{#if settings.current.enableTeamColors}
	<div class="h-1" style:background={underlineGradient}></div>
{:else}
	<div class="border-b-4 border-ctp-lavender/50" style:filter={getFiltersStyle()}></div>
{/if}

<!-- MARK: Team -->
<!-- one row: the name on the outside, then the pips, then the score against the timer. mirrored
     for the right team -->
{#snippet Team(side: 0 | 1)}
	{@const name = match.teams[side] || fallbackNames[side]}
	{@const maps = match.maps[side]}
	{@const score = match.scores[side]}
	<div
		class="relative z-10 flex h-full w-[calc(50%-99px)] items-center gap-3
            {side === 1 ? 'flex-row-reverse pr-4' : 'pl-4'}"
		style:color={HUD_TEXT}
	>
		<!-- a long name shrinks to fit, down to text-2xl, and is cut off with an ellipsis past that -->
		{#key name}
			<span
				in:fade
				class="min-w-0 flex-1 truncate leading-tight font-bold {side === 1 ? 'text-right' : ''}"
				{@attach fitText({ max: NAME_MAX_PX, min: NAME_MIN_PX }, name, settings.current.font)}
				>{name}</span
			>
		{/key}
		<!-- one box per map needed to win, filled from the outside in. on the timer's black, like
		     the score: won maps are filled with the team's colour -->
		<div
			class="flex shrink-0 gap-1.5 {side === 1 ? 'flex-row-reverse' : ''}"
			style:filter={accentFilter}
			aria-label="{maps} of {needed} maps won"
		>
			{#each { length: needed }, i (i)}
				<span
					class="size-5 rounded-sm border-[3px] bg-clip-padding transition-colors duration-500"
					style:border-color={TIMER_BLACK}
					style:background-color={i < maps ? teamAccent(side) : TIMER_BLACK}
				></span>
			{/each}
		</div>
		<!-- the current map's score in the team's colour, on a square of the timer's black against
		     the timer, so the scores and timer are one block -->
		<div
			class="flex aspect-square h-full shrink-0 items-center justify-center"
			style:background={TIMER_BLACK}
		>
			<!-- shadowed the way the HUD shadows its text: a hard copy 2px right and down, in half
			     black (measured from its player panels at 1080p) -->
			{#key score}
				<span
					in:fade
					class="text-4xl leading-none font-bold tabular-nums"
					style:color={teamAccent(side)}
					style:text-shadow={HUD_SHADOW}
					style:filter={accentFilter}>{score}</span
				>
			{/key}
		</div>
	</div>
{/snippet}
