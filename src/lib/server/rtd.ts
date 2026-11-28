import { sleep } from '$lib/util';
import { JfRtdWebSocket } from '$lib/websockets/jf-rtd/jf-rtd.svelte';

// the game server connection RTD effects go out on. each request opens and closes its own:
// cloudflare doesn't let a request use a socket another one opened. nothing is queued here
// either, as work left running after a response can be dropped: the controls space the effects
// out (see fundraising-rtd)

// how long to wait for the game server to confirm a close
const closeTimeoutMs = 3000;

/** Whether the game server accepts this token. */
export async function checkGameServer(token: string): Promise<boolean> {
	const ws = await openSocket(token);
	if (!ws) return false;
	await closeSocket(ws);
	return true;
}

/**
 * Sends the effect to the servers with these tags (every server without any), straight away.
 * False if the token's refused.
 */
export async function sendRtdEffect(
	token: string,
	effect: string,
	targets: string[] = []
): Promise<boolean> {
	const ws = await openSocket(token);
	if (!ws) return false;
	ws.sendRtdEffect(effect, targets);
	await closeSocket(ws);
	return true;
}

async function openSocket(token: string): Promise<JfRtdWebSocket | undefined> {
	const ws = new JfRtdWebSocket();
	ws.connect(token);
	const opened = await new Promise<boolean>((res) => {
		ws.addEventListener('open', () => res(true));
		ws.addEventListener('error', () => res(false));
		ws.addEventListener('close', () => res(false));
	});
	return opened ? ws : undefined;
}

// waits for the close, so the effect sent before it is out before the request ends
async function closeSocket(ws: JfRtdWebSocket) {
	const closed = new Promise<void>((res) => ws.addEventListener('close', () => res()));
	ws.close();
	await Promise.race([closed, sleep(closeTimeoutMs)]);
}
