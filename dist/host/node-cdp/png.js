/**
 * Decodificador PNG minimo (sem dependencias) para screenshots do CDP.
 * Suporta bit depth 8, color type 2 (RGB) e 6 (RGBA), sem entrelacamento
 * (exatamente o que o `Page.captureScreenshot` do Chrome devolve).
 */
import { inflateSync } from "node:zlib";
const ASSINATURA = [137, 80, 78, 71, 13, 10, 26, 10];
function u32(b, p) {
    return ((b[p] ?? 0) << 24) | ((b[p + 1] ?? 0) << 16) | ((b[p + 2] ?? 0) << 8) | (b[p + 3] ?? 0);
}
function paeth(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc)
        return a;
    if (pb <= pc)
        return b;
    return c;
}
export function decodificarPng(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 33)
        return null;
    for (let i = 0; i < ASSINATURA.length; i++) {
        if (bytes[i] !== ASSINATURA[i])
            return null;
    }
    let pos = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    let interlace = 0;
    const idats = [];
    while (pos + 12 <= bytes.length) {
        const len = u32(bytes, pos);
        const tipo = String.fromCharCode(bytes[pos + 4] ?? 0, bytes[pos + 5] ?? 0, bytes[pos + 6] ?? 0, bytes[pos + 7] ?? 0);
        const inicio = pos + 8;
        const fim = inicio + len;
        if (fim + 4 > bytes.length)
            return null;
        if (tipo === "IHDR") {
            if (len < 13)
                return null;
            width = u32(bytes, inicio);
            height = u32(bytes, inicio + 4);
            bitDepth = bytes[inicio + 8] ?? 0;
            colorType = bytes[inicio + 9] ?? 0;
            interlace = bytes[inicio + 12] ?? 0;
        }
        else if (tipo === "IDAT") {
            idats.push(bytes.subarray(inicio, fim));
        }
        else if (tipo === "IEND") {
            break;
        }
        pos = fim + 4;
    }
    if (width <= 0 || height <= 0 || width > 20_000 || height > 20_000)
        return null;
    if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0)
        return null;
    if (idats.length === 0)
        return null;
    let total = 0;
    for (const parte of idats)
        total += parte.length;
    const comprimido = new Uint8Array(total);
    let off = 0;
    for (const parte of idats) {
        comprimido.set(parte, off);
        off += parte.length;
    }
    let bruto;
    try {
        bruto = inflateSync(comprimido);
    }
    catch {
        return null;
    }
    const canais = colorType === 6 ? 4 : 3;
    const bpp = canais;
    const stride = width * canais;
    const esperado = height * (stride + 1);
    if (bruto.length < esperado)
        return null;
    const pixels = new Uint8Array(width * height * canais);
    let anterior = new Uint8Array(stride);
    let atual = new Uint8Array(stride);
    for (let y = 0; y < height; y++) {
        const base = y * (stride + 1);
        const filtro = bruto[base] ?? 0;
        for (let x = 0; x < stride; x++) {
            const v = bruto[base + 1 + x] ?? 0;
            const a = x >= bpp ? (atual[x - bpp] ?? 0) : 0;
            const b = anterior[x] ?? 0;
            const c = x >= bpp ? (anterior[x - bpp] ?? 0) : 0;
            let out;
            if (filtro === 0)
                out = v;
            else if (filtro === 1)
                out = v + a;
            else if (filtro === 2)
                out = v + b;
            else if (filtro === 3)
                out = v + ((a + b) >> 1);
            else if (filtro === 4)
                out = v + paeth(a, b, c);
            else
                return null;
            atual[x] = out & 0xff;
        }
        pixels.set(atual, y * stride);
        const tmp = anterior;
        anterior = atual;
        atual = tmp;
    }
    const rgba = new Uint8Array(width * height * 4);
    if (canais === 4) {
        rgba.set(pixels);
    }
    else {
        for (let i = 0, j = 0; i < pixels.length; i += 3, j += 4) {
            rgba[j] = pixels[i] ?? 0;
            rgba[j + 1] = pixels[i + 1] ?? 0;
            rgba[j + 2] = pixels[i + 2] ?? 0;
            rgba[j + 3] = 255;
        }
    }
    return { width, height, data: rgba };
}
export function decodificarPngBase64(base64) {
    if (typeof base64 !== "string" || base64.length === 0)
        return null;
    try {
        return decodificarPng(Buffer.from(base64, "base64"));
    }
    catch {
        return null;
    }
}
