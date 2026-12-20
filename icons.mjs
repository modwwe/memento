const paths={
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 layers:'<path d="m2 8 10-5 10 5-10 5Zm0 4.5 10 5 10-5M2 17l10 5 10-5"/>',
 study:'<path d="M3 10a9 9 0 1 1 1.5 7M3 4v6h6M12 7v5l3 2"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="m10 2-.6 2.5-2 1.2L5 5 2.5 9 4.4 11v2L2.5 15 5 19l2.4-.7 2 1.2L10 22h4l.6-2.5 2-1.2 2.4.7 2.5-4-1.9-2v-2l1.9-2L19 5l-2.4.7-2-1.2L14 2Z"/>',
 sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m4 12 5 5 11-11"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',down:'<path d="m6 9 6 6 6-6"/>',
 edit:'<path d="m16 4 4 4M3 21l5-1L21 7q2-2-1-4t-4 0L4 16Z"/>',
 merge:'<path d="M6 20v-3q0-4 6-7 6 3 6 7v3M12 10V3M8 7l4-4 4 4"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L6 20"/>',
 flame:'<path fill="#ff9952" stroke="#f68741" d="M12 2c1 5-4 7-4 10-2-1-2-3-2-3-6 11 4 15 10 12 7-3 5-11 1-13 0 3-1 3-1 3s1-6-4-9Z"/><path fill="#ffdf81" stroke="none" d="M13 12c-1 4-5 4-4 7 1 4 8 2 7-2Z"/>',
 bookmark:'<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3"/>'
}
export const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'
