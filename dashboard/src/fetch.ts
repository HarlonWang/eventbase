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

/** 同一批次内同一 URL 只请求一次；网络错误照常抛出，由该卡显示取数失败 */
export function memoizeJson(fetchFn: (url: string) => Promise<Response>): GetJson {
  const inflight = new Map<string, ReturnType<GetJson>>();
  return (url) => {
    let p = inflight.get(url);
    if (!p) {
      p = fetchFn(url).then(async (res) => ({ status: res.status, body: await res.json().catch(() => null) }));
      inflight.set(url, p);
    }
    return p;
  };
}
