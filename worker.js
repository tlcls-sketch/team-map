import * as geo from './geo.js';
onmessage = async e => {
  const { id, f, a } = e.data;
  try { const r = await geo[f](a); const move = r?.move || []; if (r) delete r.move; postMessage({ id, r }, move); } catch (x) { postMessage({ id, err: String(x?.message || x) }); }
};
