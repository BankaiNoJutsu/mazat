const pool = new Map();
export function current(id) {
  const source = pool.get(id);
  if (!source) throw Error("Unprepared style " + id);
  return source;
}
async function stock(row, lib, load) {
  const { id, n, file } = row;
  const input = await load("pieces/" + file),
    b = input.buffer,
    i = input.byteOffset;
  if (input.byteLength <= 32 * n || (input.byteLength - 32 * n) % 6)
    throw Error("Unexpected source format for " + id);
  return {
    pos: new Float32Array(b, i, n * 3),
    normal: new Float32Array(b, i + n * 12, n * 3),
    uv: new Float32Array(b, i + n * 24, n * 2),
    index: new Uint16Array(b, i + n * 32, (input.byteLength - n * 32) / 2),
  };
}
export async function prepare(rows, lib, load) {
  await Promise.all(
    rows.map(async (x) => {
      if (!pool.has(x.id)) pool.set(x.id, await stock(x, lib, load));
    }),
  );
}
