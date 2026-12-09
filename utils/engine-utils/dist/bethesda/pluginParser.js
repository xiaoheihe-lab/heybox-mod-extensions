import fs from 'node:fs';
import path from 'node:path';
const TES4_HEADER_SIZE = 24;
const FLAG_MASTER = 0x00000001;
const FLAG_LOCALIZED = 0x00000080;
const FLAG_LIGHT = 0x00000200;
const MAX_HEADER_READ_BYTES = 1024 * 1024;
function readNullTerminatedString(buf, offset, length) {
    const end = Math.min(buf.length, offset + length);
    let zero = offset;
    while (zero < end && buf[zero] !== 0)
        zero += 1;
    return buf.toString('utf8', offset, zero).trim();
}
/**
 * Pure-JS TES4 binary header parser for Skyrim LE, Skyrim SE/AE, and Fallout 4
 * `.esm` / `.esp` / `.esl` plugins (zero native dependencies).
 */
export function parseBethesdaPluginBuffer(buf, fileName, supportsEsl) {
    const ext = path.extname(fileName).toLowerCase();
    const fallbackMaster = ext === '.esm' || (supportsEsl && ext === '.esl');
    const fallbackLight = supportsEsl && ext === '.esl';
    if (buf.length < TES4_HEADER_SIZE || buf.toString('ascii', 0, 4) !== 'TES4') {
        return {
            fileName,
            isMaster: fallbackMaster,
            isLight: fallbackLight,
            isLocalized: false,
            isDummy: false,
            hasMasterFlag: false,
            hasLightFlag: false,
            formVersion: 0,
            author: '',
            description: '',
            masterList: [],
            parseFailed: true,
        };
    }
    const dataSize = buf.readUInt32LE(4);
    const flags = buf.readUInt32LE(8);
    const formVersion = buf.readUInt16LE(20);
    const hasMasterFlag = (flags & FLAG_MASTER) !== 0;
    const hasLightFlag = (flags & FLAG_LIGHT) !== 0;
    const isLocalized = (flags & FLAG_LOCALIZED) !== 0;
    const isMaster = hasMasterFlag || ext === '.esm' || (supportsEsl && ext === '.esl');
    const isLight = supportsEsl && (hasLightFlag || ext === '.esl');
    let author = '';
    let description = '';
    let isDummy = false;
    const masterList = [];
    const seenMasters = new Set();
    const limit = Math.min(buf.length, TES4_HEADER_SIZE + dataSize);
    let offset = TES4_HEADER_SIZE;
    let extendedSize = null;
    while (offset + 6 <= limit) {
        const subType = buf.toString('ascii', offset, offset + 4);
        const rawLen = buf.readUInt16LE(offset + 4);
        offset += 6;
        const subLen = extendedSize !== null ? extendedSize : rawLen;
        extendedSize = null;
        if (subType === 'XXXX' && subLen === 4 && offset + 4 <= limit) {
            extendedSize = buf.readUInt32LE(offset);
            offset += 4;
            continue;
        }
        if (offset + subLen > limit)
            break;
        if (subType === 'HEDR' && subLen >= 8) {
            const numRecords = buf.readUInt32LE(offset + 4);
            isDummy = numRecords === 0;
        }
        else if (subType === 'CNAM') {
            author = readNullTerminatedString(buf, offset, subLen);
        }
        else if (subType === 'SNAM') {
            description = readNullTerminatedString(buf, offset, subLen);
        }
        else if (subType === 'MAST') {
            const master = readNullTerminatedString(buf, offset, subLen);
            if (master) {
                const key = master.toLowerCase();
                if (!seenMasters.has(key)) {
                    seenMasters.add(key);
                    masterList.push(master);
                }
            }
        }
        offset += subLen;
    }
    return {
        fileName,
        isMaster,
        isLight,
        isLocalized,
        isDummy,
        hasMasterFlag,
        hasLightFlag,
        formVersion,
        author,
        description,
        masterList,
    };
}
export async function parseBethesdaPluginHeader(filePath, supportsEsl) {
    const fileName = path.basename(filePath);
    const ext = path.extname(fileName).toLowerCase();
    const fallback = () => ({
        fileName,
        isMaster: ext === '.esm' || (supportsEsl && ext === '.esl'),
        isLight: supportsEsl && ext === '.esl',
        isLocalized: false,
        isDummy: false,
        hasMasterFlag: false,
        hasLightFlag: false,
        formVersion: 0,
        author: '',
        description: '',
        masterList: [],
        parseFailed: true,
    });
    try {
        const handle = await fs.promises.open(filePath, 'r');
        try {
            const probe = Buffer.alloc(TES4_HEADER_SIZE);
            const { bytesRead } = await handle.read(probe, 0, TES4_HEADER_SIZE, 0);
            if (bytesRead < TES4_HEADER_SIZE || probe.toString('ascii', 0, 4) !== 'TES4') {
                return fallback();
            }
            const dataSize = probe.readUInt32LE(4);
            const totalRead = Math.min(TES4_HEADER_SIZE + dataSize, MAX_HEADER_READ_BYTES);
            const fullBuf = Buffer.alloc(totalRead);
            probe.copy(fullBuf, 0, 0, TES4_HEADER_SIZE);
            if (totalRead > TES4_HEADER_SIZE) {
                const extra = await handle.read(fullBuf, TES4_HEADER_SIZE, totalRead - TES4_HEADER_SIZE, TES4_HEADER_SIZE);
                return parseBethesdaPluginBuffer(fullBuf.subarray(0, TES4_HEADER_SIZE + extra.bytesRead), fileName, supportsEsl);
            }
            return parseBethesdaPluginBuffer(fullBuf, fileName, supportsEsl);
        }
        finally {
            await handle.close();
        }
    }
    catch {
        return fallback();
    }
}
