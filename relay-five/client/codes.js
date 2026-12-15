export const cleanCode=s=>String(s||'').replace(/[\s-]/g,'').toUpperCase();
export const validCode=s=>/^[A-HJ-NP-Z2-9]{16}$/.test(cleanCode(s));
