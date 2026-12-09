import fs from 'node:fs';
import path from 'node:path';
function rvaToOffset(rva, sections) {
    for (const section of sections) {
        const span = Math.max(section.virtualSize, section.rawSize);
        if (rva >= section.virtualAddress && rva < section.virtualAddress + span) {
            return section.rawPointer + (rva - section.virtualAddress);
        }
    }
    return -1;
}
function readResourceDirectoryEntries(buf, dirOffset) {
    if (dirOffset < 0 || dirOffset + 16 > buf.length)
        return [];
    const namedCount = buf.readUInt16LE(dirOffset + 12);
    const idCount = buf.readUInt16LE(dirOffset + 14);
    const total = namedCount + idCount;
    const entries = [];
    let pos = dirOffset + 16;
    for (let i = 0; i < total && pos + 8 <= buf.length; i += 1, pos += 8) {
        const nameOrId = buf.readUInt32LE(pos);
        const offsetToData = buf.readUInt32LE(pos + 4);
        entries.push({
            id: nameOrId,
            isDir: (offsetToData & 0x80000000) !== 0,
            offset: offsetToData & 0x7fffffff,
        });
    }
    return entries;
}
function parseVersionFromResourceData(buf, offset, size) {
    const end = Math.min(buf.length, offset + size);
    // VS_FIXEDFILEINFO signature: 0xFEEF04BD in little-endian (BD 04 EF FE)
    for (let pos = offset; pos + 20 <= end; pos += 4) {
        if (buf[pos] === 0xbd
            && buf[pos + 1] === 0x04
            && buf[pos + 2] === 0xef
            && buf[pos + 3] === 0xfe) {
            const ms = buf.readUInt32LE(pos + 8);
            const ls = buf.readUInt32LE(pos + 12);
            const major = (ms >>> 16) & 0xffff;
            const minor = ms & 0xffff;
            const build = (ls >>> 16) & 0xffff;
            const revision = ls & 0xffff;
            return `${major}.${minor}.${build}.${revision}`;
        }
    }
    return undefined;
}
/**
 * Pure-JS PE32/PE32+ VS_FIXEDFILEINFO FileVersion extractor (zero native dependencies).
 */
export function parsePeFileVersionBuffer(buf) {
    if (buf.length < 0x40 || buf[0] !== 0x4d || buf[1] !== 0x5a)
        return undefined; // 'MZ'
    const peOffset = buf.readUInt32LE(0x3c);
    if (peOffset + 24 > buf.length)
        return undefined;
    if (buf.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0')
        return undefined;
    const numberOfSections = buf.readUInt16LE(peOffset + 6);
    const sizeOfOptionalHeader = buf.readUInt16LE(peOffset + 20);
    const optOffset = peOffset + 24;
    if (optOffset + sizeOfOptionalHeader > buf.length || sizeOfOptionalHeader < 96)
        return undefined;
    const magic = buf.readUInt16LE(optOffset);
    let dataDirOffset;
    if (magic === 0x10b) {
        dataDirOffset = optOffset + 96; // PE32
    }
    else if (magic === 0x20b) {
        dataDirOffset = optOffset + 112; // PE32+
    }
    else {
        return undefined;
    }
    // Resource Directory is DataDirectory index 2 (offset +16 bytes from start of DataDirectory array)
    if (dataDirOffset + 24 > optOffset + sizeOfOptionalHeader)
        return undefined;
    const resourceRva = buf.readUInt32LE(dataDirOffset + 16);
    const resourceSize = buf.readUInt32LE(dataDirOffset + 20);
    if (!resourceRva || !resourceSize)
        return undefined;
    const sectionTableOffset = optOffset + sizeOfOptionalHeader;
    const sections = [];
    for (let i = 0; i < numberOfSections; i += 1) {
        const off = sectionTableOffset + i * 40;
        if (off + 40 > buf.length)
            break;
        sections.push({
            virtualSize: buf.readUInt32LE(off + 8),
            virtualAddress: buf.readUInt32LE(off + 12),
            rawSize: buf.readUInt32LE(off + 16),
            rawPointer: buf.readUInt32LE(off + 20),
        });
    }
    const resBase = rvaToOffset(resourceRva, sections);
    if (resBase < 0)
        return undefined;
    // Level 1: resource type RT_VERSION = 16
    const rtVersion = readResourceDirectoryEntries(buf, resBase).find((entry) => entry.id === 16 && entry.isDir);
    if (!rtVersion)
        return undefined;
    // Level 2: version resource ID
    for (const nameEntry of readResourceDirectoryEntries(buf, resBase + rtVersion.offset)) {
        if (!nameEntry.isDir)
            continue;
        // Level 3: language ID -> IMAGE_RESOURCE_DATA_ENTRY
        for (const langEntry of readResourceDirectoryEntries(buf, resBase + nameEntry.offset)) {
            if (langEntry.isDir)
                continue;
            const dataEntryOffset = resBase + langEntry.offset;
            if (dataEntryOffset + 16 > buf.length)
                continue;
            const dataRva = buf.readUInt32LE(dataEntryOffset);
            const dataSize = buf.readUInt32LE(dataEntryOffset + 4);
            const fileOffset = rvaToOffset(dataRva, sections);
            if (fileOffset < 0 || dataSize < 20)
                continue;
            const version = parseVersionFromResourceData(buf, fileOffset, dataSize);
            if (version)
                return version;
        }
    }
    return undefined;
}
export async function readPeFileVersion(filePath) {
    try {
        const stat = await fs.promises.stat(filePath);
        if (!stat.isFile())
            return undefined;
        // Guard against reading multi-hundred-MB files entirely; Bethesda game exes are ~30-70 MB,
        // and we only need headers + the .rsrc section. Read headers first, then read .rsrc if needed!
        const handle = await fs.promises.open(filePath, 'r');
        try {
            const headerBuf = Buffer.alloc(Math.min(stat.size, 8192));
            const { bytesRead } = await handle.read(headerBuf, 0, headerBuf.length, 0);
            if (bytesRead < 0x40 || headerBuf[0] !== 0x4d || headerBuf[1] !== 0x5a)
                return undefined;
            const peOffset = headerBuf.readUInt32LE(0x3c);
            if (peOffset + 24 > bytesRead || headerBuf.toString('ascii', peOffset, peOffset + 4) !== 'PE\0\0') {
                return undefined;
            }
            const numberOfSections = headerBuf.readUInt16LE(peOffset + 6);
            const sizeOfOptionalHeader = headerBuf.readUInt16LE(peOffset + 20);
            const optOffset = peOffset + 24;
            const sectionTableEnd = optOffset + sizeOfOptionalHeader + numberOfSections * 40;
            if (sectionTableEnd > bytesRead)
                return undefined;
            const magic = headerBuf.readUInt16LE(optOffset);
            const dataDirOffset = magic === 0x10b ? optOffset + 96 : magic === 0x20b ? optOffset + 112 : -1;
            if (dataDirOffset < 0 || dataDirOffset + 24 > optOffset + sizeOfOptionalHeader)
                return undefined;
            const resourceRva = headerBuf.readUInt32LE(dataDirOffset + 16);
            const resourceSize = headerBuf.readUInt32LE(dataDirOffset + 20);
            if (!resourceRva || !resourceSize)
                return undefined;
            const sections = [];
            for (let i = 0; i < numberOfSections; i += 1) {
                const off = optOffset + sizeOfOptionalHeader + i * 40;
                sections.push({
                    virtualSize: headerBuf.readUInt32LE(off + 8),
                    virtualAddress: headerBuf.readUInt32LE(off + 12),
                    rawSize: headerBuf.readUInt32LE(off + 16),
                    rawPointer: headerBuf.readUInt32LE(off + 20),
                });
            }
            const resSection = sections.find((section) => {
                const span = Math.max(section.virtualSize, section.rawSize);
                return resourceRva >= section.virtualAddress && resourceRva < section.virtualAddress + span;
            });
            if (!resSection || resSection.rawSize === 0)
                return undefined;
            // Read only the resource section slice (capped at 4 MiB to stay fast and bounded).
            const readLen = Math.min(resSection.rawSize, stat.size - resSection.rawPointer, 4 * 1024 * 1024);
            if (readLen <= 0)
                return undefined;
            const resBuf = Buffer.alloc(readLen);
            await handle.read(resBuf, 0, readLen, resSection.rawPointer);
            const resBaseInSlice = resourceRva - resSection.virtualAddress;
            if (resBaseInSlice < 0 || resBaseInSlice >= readLen)
                return undefined;
            const rtVersion = readResourceDirectoryEntries(resBuf, resBaseInSlice).find((entry) => entry.id === 16 && entry.isDir);
            if (!rtVersion)
                return undefined;
            for (const nameEntry of readResourceDirectoryEntries(resBuf, resBaseInSlice + rtVersion.offset)) {
                if (!nameEntry.isDir)
                    continue;
                for (const langEntry of readResourceDirectoryEntries(resBuf, resBaseInSlice + nameEntry.offset)) {
                    if (langEntry.isDir)
                        continue;
                    const dataEntryOffset = resBaseInSlice + langEntry.offset;
                    if (dataEntryOffset + 16 > resBuf.length)
                        continue;
                    const dataRva = resBuf.readUInt32LE(dataEntryOffset);
                    const dataSize = resBuf.readUInt32LE(dataEntryOffset + 4);
                    const dataInSlice = dataRva - resSection.virtualAddress;
                    if (dataInSlice < 0 || dataInSlice + 20 > resBuf.length)
                        continue;
                    const version = parseVersionFromResourceData(resBuf, dataInSlice, dataSize);
                    if (version)
                        return version;
                }
            }
            return undefined;
        }
        finally {
            await handle.close();
        }
    }
    catch {
        return undefined;
    }
}
/**
 * Finds installed xSE runtime DLLs (e.g. `skse64_1_6_1170.dll`, `f4se_1_10_984.dll`)
 * and extracts the game runtime version they were compiled for.
 */
export async function detectInstalledScriptExtenderDlls(gamePath, dllPrefix) {
    try {
        const entries = await fs.promises.readdir(gamePath);
        const escaped = dllPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = new RegExp(`^${escaped}(\\d+)_(\\d+)_(\\d+)(?:_(\\d+))?\\.dll$`, 'i');
        const results = [];
        for (const name of entries) {
            const match = pattern.exec(name);
            if (!match)
                continue;
            const parts = [match[1], match[2], match[3], ...(match[4] ? [match[4]] : [])];
            results.push({
                dllName: name,
                targetGameVersion: parts.join('.'),
            });
        }
        return results;
    }
    catch {
        return [];
    }
}
export function gameVersionsMatch(exeVersion, dllTargetVersion) {
    const left = exeVersion.split('.').map(Number);
    const right = dllTargetVersion.split('.').map(Number);
    const len = Math.min(left.length, right.length, 3);
    if (len === 0)
        return true;
    for (let i = 0; i < len; i += 1) {
        if (left[i] !== right[i])
            return false;
    }
    return true;
}
export async function readInstalledScriptExtenderVersion(gamePath, loaderExe) {
    return readPeFileVersion(path.join(gamePath, loaderExe));
}
