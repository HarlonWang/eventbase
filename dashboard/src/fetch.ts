import type { GetJson, Row } from "./types.js";

/** 同一批次内 SQL 文本相同只请求一次；每个调用方拿到各自的数组副本，排序等原地操作互不影响 */
export function memoize(run: (sql: string) => Promise<Row[]>): (sql: string) => Promise<Row[]> {
  const inflight = new Map<string, Promise<Row[]>>();
  return (sql) => {
    let p = inflight.get(sql);
    if (!p) {
      p = run(sql);
      inflight.set(sql, p);
    }
    return p.then((rows) => rows.slice());
  };
}

/** 同一批次内同一 URL 只请求一次，各调用方拿到各自的 body 副本；网络与读响应体错误照常抛出，只有不是 JSON 时 body 为 null */
export function memoizeJson(fetchFn: (url: string) => Promise<Response>): GetJson {
  const inflight = new Map<string, ReturnType<GetJson>>();
  return (url) => {
    let p = inflight.get(url);
    if (!p) {
      p = fetchFn(url).then(async (res) => ({ status: res.status, body: parseJson(await res.text()) }));
      inflight.set(url, p);
    }
    return p.then((r) => ({ status: r.status, body: structuredClone(r.body) }));
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
