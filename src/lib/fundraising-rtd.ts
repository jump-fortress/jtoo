import { Dwb } from '$lib/api/dwb/api-dwb';
import { gameServerToken, updateGameServerStatus } from '$lib/game-server.svelte';
import { settings } from '$lib/storage.svelte';
import { rtdEffectFor } from '$lib/rtd-effect';
import type { Donation } from '$lib/types.svelte';
import { sleep } from '$lib/util';

// the least time between effects, whichever servers they go to
const secondsBetweenEffects = 30;

/**
 * Sends an RTD effect to the game for each new donation of $20 or more: the one the message
 * asks for ('rtd snail'), or one picked from its id (see rtdEffectFor). Run it in one place
 * only (the controls), or a donation could fire twice. Returns a function that stops it.
 */
export function watchRtdDonations(): () => void {
	// setCursor('');
	const startedAt = Date.now();
	let latestDonations: Donation[] = [];
	let processing = false;
	let stopped = false;

	const donationsSubId = Dwb.subscribeToDonations((donations) => {
		// donations.at(-2)!.message = 'rtd: snail';
		// donations.at(-2)!.amount = 30;
		// donations.at(-2)!.createdAt = new Date(startedAt).toISOString();
		//
		// donations.at(-1)!.message = 'rtd: funnyfeeling';
		// donations.at(-1)!.amount = 30;
		// donations.at(-1)!.createdAt = new Date(startedAt).toISOString();
		// console.log(donations);
		latestDonations = donations;
		processNewDonations();
	});

	/**
	 * Sends the effects of new donations in order, at least secondsBetweenEffects apart. Only one
	 * loop runs: donations that arrive while it's sending or waiting are picked up by it, not by a
	 * second loop that would send the same effects again.
	 */
	async function processNewDonations() {
		if (processing) return;
		processing = true;
		try {
			let pending = unprocessed(latestDonations);
			while (pending.length > 0) {
				for (const d of pending) {
					// console.log(d);
					const rtd = rtdEffectFor(d);
					if (rtd) await waitForNextEffect();
					// a restarted watcher has its own loop
					if (stopped) return;
					// marked before sending, so a donation never fires twice, but after the wait,
					// so one that's still waiting isn't skipped by a reload
					setCursor(d.id);
					if (rtd) {
						// saved before sending too, in case the page reloads before the response
						setLastEffectAt(Date.now());
						await sendRtdEffect(rtd.effect);
						// the effect went out at some point during the request: count from its end
						setLastEffectAt(Date.now());
					}
				}
				// donations that came in while effects were being sent
				pending = unprocessed(latestDonations);
			}
		} finally {
			processing = false;
		}
	}

	function unprocessed(donations: Donation[]): Donation[] {
		let idx = donations.findIndex((d) => d.id === getCursor());
		if (idx === -1) {
			// no record of what was processed (rtd just enabled, a new event or cleared storage):
			// treat donations from before this started as processed, so old ones don't fire again.
			// the list is oldest first; a donation without a valid date counts as old
			idx = donations.findLastIndex((d) => !(Date.parse(d.createdAt ?? '') >= startedAt));
			// saved straight away, so later updates match by id instead of by date
			if (idx > -1) setCursor(donations[idx].id);
		}
		return donations.slice(idx + 1);
	}

	return () => {
		stopped = true;
		Dwb.unsubscribeFromDonations(donationsSubId);
	};
}

// the last donation sent (or skipped), so a reload doesn't fire old donations again. saved under
// its own key, which only this writes: kept in fundraisingState, the overlay saving that whole
// state (eg: its donation cards' place) could put back an older id from its copy, and the
// donations after it would fire twice
const CURSOR_KEY = 'lastDonationProcessedByRtdId';

function getCursor(): string {
	try {
		return localStorage.getItem(CURSOR_KEY) ?? '';
	} catch {
		return '';
	}
}

function setCursor(id: string) {
	try {
		localStorage.setItem(CURSOR_KEY, id);
	} catch {
		// storage unavailable: a reload may fire the latest donations again
	}
}

// when the last effect was sent. saved, so a reload doesn't cut the wait short, and kept here as
// well in case storage is unavailable
const LAST_EFFECT_KEY = 'lastRtdEffectSentAt';
let lastEffectAt = 0;

function getLastEffectAt(): number {
	try {
		return Math.max(lastEffectAt, Number(localStorage.getItem(LAST_EFFECT_KEY)) || 0);
	} catch {
		return lastEffectAt;
	}
}

function setLastEffectAt(time: number) {
	lastEffectAt = time;
	try {
		localStorage.setItem(LAST_EFFECT_KEY, String(time));
	} catch {
		// storage unavailable: a reload may cut the wait short
	}
}

/** Waits until it's been secondsBetweenEffects since the last effect. */
async function waitForNextEffect() {
	// checked again after each wait: a stopped watcher's last request can end during it, which
	// moves the time on
	for (;;) {
		const now = Date.now();
		// the clock was set back: wait from now, rather than until it catches up
		if (getLastEffectAt() > now) setLastEffectAt(now);
		const remaining = getLastEffectAt() + secondsBetweenEffects * 1000 - now;
		if (remaining <= 0) return;
		await sleep(remaining);
	}
}

async function sendRtdEffect(effect: string) {
	try {
		// none picked: every server
		const targets = settings.current.rtdTargetServers.join(',');
		const resp = await fetch(
			`/api/rtd/${effect}?token=${gameServerToken()}&targets=${encodeURIComponent(targets)}`
		);
		await updateGameServerStatus(resp.clone());
		if (resp.status !== 204) {
			console.error(await resp.text());
		}
	} catch (e) {
		// one failed request shouldn't stop the donations after it
		console.error(`rtd: sending ${effect} failed`, e);
	}
}
