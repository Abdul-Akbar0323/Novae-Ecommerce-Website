export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
let csrf = '';
let sessionPromise: Promise<any> | null = null;
export async function session(force = false): Promise<any> {
  if (force) sessionPromise = null;
  if (!sessionPromise) sessionPromise = fetch('/api/v1/session', { credentials: 'same-origin' })
    .then(async response => {
      if (!response.ok) throw new ApiError('Unable to load your session. Check that the backend and database are running.', response.status);
      const result = await response.json(); csrf = result.csrf; return result;
    }).catch(error => { sessionPromise = null; throw error; });
  return sessionPromise;
}
export async function api<T = any>(path: string, options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const method = options.method || 'GET';
  try {
    await session();
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(`/api/v1${path}`, {
        method, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}), ...options.headers },
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
      const data = await response.json().catch(() => ({ error: 'The API returned an invalid response. Check the backend URL and server logs.' }));
      // Only retry an explicit rejection before route execution; never retry a transport failure here.
      if (attempt === 0 && response.status === 403 && data.code === 'SESSION_EXPIRED') { await session(true); continue; }
      if (!response.ok) throw new ApiError(data.error || 'Request failed', response.status);
      return data;
    }
    throw new ApiError('Session could not be refreshed. Reload this page.', 403);
  } catch (error) {
    if (error instanceof TypeError) throw new ApiError('Cannot reach the store API. Check that the backend is running, then retry.', 0);
    throw error;
  }
}
export async function authChanged() { await session(true); window.dispatchEvent(new Event('novae-auth')); }
export interface SavedOrder {id:string;orderNumber:string;status:string;fulfillment:string;paymentStatus:string;paymentMethod:string;currency:string;subtotal:number;discount:number;shipping:number;total:number;address:Record<string,string>;tracking:string|null;createdAt:string;items:{id:string;name:string;image:string;color:string;size:string;quantity:number;unitPrice:number}[];history:{id:string;status:string;note:string;createdAt:string}[]}
export interface Quote {subtotal:number;discount:number;shipping:number;total:number;currency:string;fingerprint:string}
export const money=(cents:number)=>new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR'}).format(cents/100);

export async function uploadImage(file:File){const s=await session();const r=await fetch('/api/v1/admin/uploads',{method:'POST',credentials:'same-origin',headers:{'Content-Type':file.type,'X-CSRF-Token':s.csrf},body:file});const data=await r.json();if(!r.ok)throw new ApiError(data.error||'Upload failed',r.status);return data.url as string;}
