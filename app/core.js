/*
 * core.js
 * Reine, browserunabhaengige Logik: CRC32, PNG Metadaten Chunks, ZIP Aufbau.
 * Kein DOM Zugriff hier, damit dieser Teil separat (z.B. mit Node) testbar bleibt.
 * Wird als klassisches Script eingebunden (kein type="module"), damit es auch
 * ueber file:// ohne CORS Probleme laedt. Stellt window.KICore bereit.
 */
(function (global) {
  "use strict";

  function makeCrc32Table() {
    const table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  }
  const CRC_TABLE = makeCrc32Table();

  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function uint32ToBytesBE(n) {
    return new Uint8Array([(n >>> 24) & 0xFF, (n >>> 16) & 0xFF, (n >>> 8) & 0xFF, n & 0xFF]);
  }

  function concatBytes(arrays) {
    let total = 0;
    for (const a of arrays) total += a.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) { out.set(a, offset); offset += a.length; }
    return out;
  }

  function asciiBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xFF;
    return out;
  }

  function readUint32BE(bytes, offset) {
    return (bytes[offset] * 0x1000000) + (bytes[offset + 1] << 16) + (bytes[offset + 2] << 8) + bytes[offset + 3];
  }

  // ---------- PNG: iTXt Chunk bauen und einfuegen ----------
  function buildITXtChunk(keyword, text) {
    const encoder = new TextEncoder();
    const keywordBytes = asciiBytes(keyword);
    const textBytes = encoder.encode(text);
    const data = concatBytes([
      keywordBytes, new Uint8Array([0]),
      new Uint8Array([0]), // Kompressions Flag: 0 = unkomprimiert
      new Uint8Array([0]), // Kompressionsmethode
      new Uint8Array([0]), // Sprachtag (leer)
      new Uint8Array([0]), // uebersetztes Keyword (leer)
      textBytes
    ]);
    const type = asciiBytes('iTXt');
    const crc = crc32(concatBytes([type, data]));
    return concatBytes([uint32ToBytesBE(data.length), type, data, uint32ToBytesBE(crc)]);
  }

  // Unsigniertes XMP Paket. Bewusst ohne kryptographische Signatur (kein C2PA
  // Content Credential), da dafuer eine eigene Zertifizierungsstelle noetig
  // waere. Nutzt dieselbe IPTC DigitalSourceType Vokabular wie C2PA Manifeste.
  function buildXmpChunk(sourceType, description) {
    const safeDesc = description.replace(/[<>&]/g, function (c) {
      return c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&amp;';
    });
    const xmp = '<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
      '<x:xmpmeta xmlns:x="adobe:ns:meta/">' +
      '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
      '<rdf:Description rdf:about="" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
      'xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/">' +
      '<dc:description><rdf:Alt><rdf:li xml:lang="x-default">' + safeDesc + '</rdf:li></rdf:Alt></dc:description>' +
      '<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/' + sourceType + '</Iptc4xmpExt:DigitalSourceType>' +
      '</rdf:Description></rdf:RDF></x:xmpmeta>' +
      '<?xpacket end="w"?>';
    return buildITXtChunk('XML:com.adobe.xmp', xmp);
  }

  function insertPngTextChunks(arrayBuffer, chunksToInsert) {
    const bytes = new Uint8Array(arrayBuffer);
    const sig = bytes.slice(0, 8);
    let offset = 8;
    const parts = [sig];
    let inserted = false;
    while (offset < bytes.length) {
      const length = readUint32BE(bytes, offset);
      const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
      const chunkTotalLen = 4 + 4 + length + 4;
      const chunkBytes = bytes.slice(offset, offset + chunkTotalLen);
      parts.push(chunkBytes);
      offset += chunkTotalLen;
      if (type === 'IHDR' && !inserted) {
        for (const c of chunksToInsert) parts.push(c);
        inserted = true;
      }
    }
    return concatBytes(parts);
  }

  // ---------- Minimaler ZIP Writer (Store, ohne Kompression) ----------
  function buildZip(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const dosTime = 0, dosDate = 0x21;

    function le16(n) { return new Uint8Array([n & 0xFF, (n >> 8) & 0xFF]); }
    function le32(n) { return new Uint8Array(uint32ToBytesBE(n)).reverse(); }

    for (const f of files) {
      const nameBytes = new TextEncoder().encode(f.name);
      const crc = crc32(f.data);
      const size = f.data.length;

      const localHeader = concatBytes([
        new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
        le16(20), le16(0), le16(0),
        le16(dosTime), le16(dosDate),
        le32(crc), le32(size), le32(size),
        le16(nameBytes.length), le16(0),
        nameBytes
      ]);
      localParts.push(localHeader, f.data);

      const centralHeader = concatBytes([
        new Uint8Array([0x50, 0x4b, 0x01, 0x02]),
        le16(20), le16(20), le16(0), le16(0),
        le16(dosTime), le16(dosDate),
        le32(crc), le32(size), le32(size),
        le16(nameBytes.length), le16(0), le16(0), le16(0), le16(0),
        le32(0), le32(offset),
        nameBytes
      ]);
      centralParts.push(centralHeader);
      offset += localHeader.length + f.data.length;
    }

    const centralDir = concatBytes(centralParts);
    const eocd = concatBytes([
      new Uint8Array([0x50, 0x4b, 0x05, 0x06]),
      le16(0), le16(0),
      le16(files.length), le16(files.length),
      le32(centralDir.length), le32(offset),
      le16(0)
    ]);
    return concatBytes([concatBytes(localParts), centralDir, eocd]);
  }

  global.KICore = {
    crc32,
    uint32ToBytesBE,
    concatBytes,
    asciiBytes,
    readUint32BE,
    buildITXtChunk,
    buildXmpChunk,
    insertPngTextChunks,
    buildZip
  };
})(window);
