import type { Donation } from '$lib/types.svelte';

// other names people have confirmed are theirs, and the name to count them under. all lowercase
const aliases = new Map([
	['vice', 'hiei'],
	['hee-yay', 'hiei']
]);

/**
 * The biggest donations, biggest first, with each person's added together (the earliest to
 * donate first on a tie). Takes donations oldest first. Each keeps the id of the person's first
 * donation, so it stays the same as they donate more, and has the message of their biggest
 * donation that has one.
 *
 * People are matched by name, ignoring case and spacing, plus the aliases above. Not by DWB's
 * donor id: that could link names publicly without the person's ok. Donations without a name
 * (anonymous, or removed by moderation) could be from anyone, so they're never added together.
 */
export function topDonations(donations: Donation[], count: number): Donation[] {
	const people = new Map<string, Donation[]>();
	for (const d of donations) {
		const name = d.name?.trim().replace(/\s+/g, ' ').toLowerCase();
		// prefixed, so an id can't match a name
		const key = name && name !== 'anonymous' ? `name:${aliases.get(name) ?? name}` : `id:${d.id}`;
		const theirs = people.get(key);
		if (theirs) theirs.push(d);
		else people.set(key, [d]);
	}

	return [...people.values()]
		.map((theirs) => ({
			...theirs[0]!,
			// rounded to the cent, as adding decimals can be slightly off (eg: 0.1 + 0.2)
			amount: Math.round(theirs.reduce((sum, d) => sum + d.amount, 0) * 100) / 100,
			message: theirs.filter((d) => d.message).sort((a, b) => b.amount - a.amount)[0]?.message
		}))
		.sort((a, b) => b.amount - a.amount)
		.slice(0, count);
}
