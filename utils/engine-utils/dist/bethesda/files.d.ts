export declare function readText(filePath: string | undefined, encoding?: BufferEncoding): Promise<string | undefined>;
export declare function atomicWrite(filePath: string, content: string | Buffer, encoding?: BufferEncoding): Promise<void>;
export declare function isRegularFile(filePath: string): Promise<boolean>;
export declare function isDirectory(dirPath: string): Promise<boolean>;
export declare function normalizeSlash(value: string): string;
export declare function normalizeArchiveEntryPath(raw: string): string | null;
export declare function isJunkArchiveEntry(relativePath: string): boolean;
