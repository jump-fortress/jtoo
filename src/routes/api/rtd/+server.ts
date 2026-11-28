import { checkGameServer } from '$lib/server/rtd';
import type { RequestHandler } from '@sveltejs/kit';

// checks the game server accepts the token, so the controls can show whether RTD will work
// before a donation needs it
export const GET: RequestHandler = async ({ url }) => {
	const token = url.searchParams.get('token');
	if (!token) {
		return new Response(`token is not included`, { status: 401 });
	}

	if (!(await checkGameServer(token))) {
		return new Response('invalid token', { status: 401 });
	}

	return new Response(null, { status: 204 });
};
