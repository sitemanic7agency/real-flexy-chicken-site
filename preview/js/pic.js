// Fetches a picture and unpacks it away from the page's own thread. A browser that can't do that gets an ordinary image instead.
export async function picture(url, options) {
  try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return await createImageBitmap(await r.blob(), options); } catch {
    const im = new Image(); im.src = url; await new Promise((ok, no) => { im.onload = ok; im.onerror = no; }); try { await im.decode(); } catch { /* draw it anyway */ } return im;
  }
}
