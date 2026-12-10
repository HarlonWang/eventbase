import { describe, expect, it } from "vitest";
import { memoizeJson } from "../src/fetch";

describe("memoizeJson", () => {
  it("同一 URL 只请求一次，各调用方拿到同一份解析结果", async () => {
    const urls: string[] = [];
    const get = memoizeJson(async (url) => {
      urls.push(url);
      return new Response(JSON.stringify({ version: "v1" }), { status: 200 });
    });
    const [a, b] = await Promise.all([get("https://x/a.json"), get("https://x/a.json")]);
    expect(urls).toEqual(["https://x/a.json"]);
    expect(a).toEqual({ status: 200, body: { version: "v1" } });
    expect(b).toEqual(a);
    expect(b.body).not.toBe(a.body);
  });

  it("非 2xx 不抛错，交给调用方看 status；body 不是 JSON 时为 null", async () => {
    const get = memoizeJson(async () => new Response("not found", { status: 404 }));
    expect(await get("https://x/missing.json")).toEqual({ status: 404, body: null });
  });

  it("读响应体失败照常抛出，不当成没有数据", async () => {
    const body = new ReadableStream({ start: (c) => c.error(new TypeError("network error")) });
    const get = memoizeJson(async () => new Response(body, { status: 200 }));
    await expect(get("https://x/a.json")).rejects.toThrow("network error");
  });

  it("网络错误照常抛出，由该卡显示取数失败", async () => {
    const get = memoizeJson(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(get("https://x/a.json")).rejects.toThrow("Failed to fetch");
  });
});
