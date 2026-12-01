import type {Profile} from "./account-session.mjs";
export type Dashboard={version:1;role:Profile["role"];metrics:Record<string,number>};
export function decodeDashboard(data:unknown,role:Profile["role"]):Dashboard|null;
export function loadDashboard(base:string|undefined,token:string,role:Profile["role"],options?:{fetcher?:typeof fetch;signal?:AbortSignal}):Promise<Dashboard|null>;
