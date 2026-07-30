export declare class ResponseTooLargeError extends Error {
    readonly receivedBytes: number;
    constructor(receivedBytes: number);
}
export declare class ResponseReadError extends Error {
    constructor();
}
export declare function cancelResponseBody(response: Response): Promise<void>;
export declare function readBoundedText(response: Response, maxBytes: number): Promise<string>;
//# sourceMappingURL=http.d.ts.map