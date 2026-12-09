export declare const MAX_XML_BYTES: number;
export declare const MAX_OPTIONS = 2000;
export interface AssertSupportedXmlFeaturesOptions {
    allowExtendedDependencies?: boolean;
}
export declare function decodeXmlContent(raw: string | Buffer | Uint8Array): string;
export declare function assertSafeXml(xml: string): void;
export declare function assertSupportedXmlFeatures(xml: string, options?: AssertSupportedXmlFeaturesOptions): void;
