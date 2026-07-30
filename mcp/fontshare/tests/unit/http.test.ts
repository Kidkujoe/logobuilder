import { describe, expect, it, vi } from "vitest";

import {
  ResponseReadError,
  ResponseTooLargeError,
  cancelResponseBody,
  readBoundedText,
} from "../../src/providers/http.js";

function fakeResponse(
  headers: ConstructorParameters<typeof Headers>[0],
  reader: {
    read: () => Promise<
      | { done: false; value: Uint8Array }
      | { done: true; value: undefined }
    >;
    cancel: () => Promise<void>;
  },
): Response {
  return {
    headers: new Headers(headers),
    body: { getReader: () => reader },
  } as unknown as Response;
}

describe("bounded response reader", () => {
  it("cancels before rejecting a declared oversized body", async () => {
    const cancel = vi.fn(async () => undefined);
    const response = {
      headers: new Headers({ "content-length": "11" }),
      body: { cancel },
    } as unknown as Response;

    await expect(readBoundedText(response, 10)).rejects.toBeInstanceOf(
      ResponseTooLargeError,
    );
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels the reader when streamed bytes cross the boundary", async () => {
    const cancel = vi.fn(async () => undefined);
    const chunks = [
      { done: false as const, value: new Uint8Array(6) },
      { done: false as const, value: new Uint8Array(5) },
    ];
    const reader = {
      read: vi.fn(async () => chunks.shift() ?? { done: true as const, value: undefined }),
      cancel,
    };

    await expect(readBoundedText(fakeResponse({}, reader), 10)).rejects.toBeInstanceOf(
      ResponseTooLargeError,
    );
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels the reader and redacts a stream read failure", async () => {
    const cancel = vi.fn(async () => undefined);
    const reader = {
      read: vi.fn(async () => {
        throw new Error("private stream failure");
      }),
      cancel,
    };

    const error = await readBoundedText(fakeResponse({}, reader), 10).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ResponseReadError);
    expect(String((error as Error).message)).not.toContain("private");
    expect(cancel).toHaveBeenCalledOnce();
  });

  it("cancels an unread response body through the shared helper", async () => {
    const cancel = vi.fn(async () => undefined);
    const response = { body: { cancel } } as unknown as Response;

    await cancelResponseBody(response);

    expect(cancel).toHaveBeenCalledOnce();
  });
});
