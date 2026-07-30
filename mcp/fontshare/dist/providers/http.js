export class ResponseTooLargeError extends Error {
    receivedBytes;
    constructor(receivedBytes) {
        super("Provider response exceeded the byte limit");
        this.receivedBytes = receivedBytes;
        this.name = "ResponseTooLargeError";
    }
}
export class ResponseReadError extends Error {
    constructor() {
        super("Provider response could not be read");
        this.name = "ResponseReadError";
    }
}
export async function cancelResponseBody(response) {
    if (response.body === null) {
        return;
    }
    try {
        await response.body.cancel();
    }
    catch {
        // Cancellation is best-effort and must not replace the public provider error.
    }
}
export async function readBoundedText(response, maxBytes) {
    const declaredLength = response.headers.get("content-length");
    if (declaredLength !== null) {
        const declaredBytes = Number(declaredLength);
        if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
            await cancelResponseBody(response);
            throw new ResponseTooLargeError(declaredBytes);
        }
    }
    if (response.body === null) {
        return "";
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let receivedBytes = 0;
    let completed = false;
    let text = "";
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk.done) {
                completed = true;
                return text + decoder.decode();
            }
            receivedBytes += chunk.value.byteLength;
            if (receivedBytes > maxBytes) {
                throw new ResponseTooLargeError(receivedBytes);
            }
            text += decoder.decode(chunk.value, { stream: true });
        }
    }
    catch (error) {
        if (error instanceof ResponseTooLargeError) {
            throw error;
        }
        throw new ResponseReadError();
    }
    finally {
        if (!completed) {
            try {
                await reader.cancel();
            }
            catch {
                // Preserve the size/read error that caused cancellation.
            }
        }
        reader.releaseLock();
    }
}
//# sourceMappingURL=http.js.map