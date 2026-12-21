import { handle, type Env } from '../_lib/app';
export const onRequest = (ctx: { request: Request; env: Env }) => handle(ctx.request, ctx.env);
