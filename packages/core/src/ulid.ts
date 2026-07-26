const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

let lastTime = 0;
let lastRandom = new Uint8Array(10);

function encodeTime(time: number, length: number): string {
  let out = "";
  for (let i = length - 1; i >= 0; i--) {
    const mod = time % 32;
    out = ENCODING[mod]! + out;
    time = (time - mod) / 32;
  }
  return out;
}

function encodeRandom(bytes: Uint8Array): string {
  // 10 bytes = 80 bits → 16 base32 chars
  // Process as two 40-bit chunks
  let out = "";
  for (let chunk = 0; chunk < 2; chunk++) {
    const offset = chunk * 5;
    let value = 0;
    for (let i = 0; i < 5; i++) {
      value = value * 256 + bytes[offset + i]!;
    }
    let part = "";
    for (let i = 0; i < 8; i++) {
      part = ENCODING[value % 32]! + part;
      value = Math.floor(value / 32);
    }
    out += part;
  }
  return out;
}

function incrementRandom(bytes: Uint8Array): void {
  for (let i = bytes.length - 1; i >= 0; i--) {
    if (bytes[i]! < 255) {
      bytes[i]!++;
      return;
    }
    bytes[i] = 0;
  }
}

export function ulid(now?: number): string {
  const time = now ?? Date.now();

  if (time === lastTime) {
    incrementRandom(lastRandom);
  } else {
    lastTime = time;
    lastRandom = new Uint8Array(10);
    crypto.getRandomValues(lastRandom);
  }

  return encodeTime(time, 10) + encodeRandom(lastRandom);
}

export function ulidTimestamp(id: string): number {
  let time = 0;
  for (let i = 0; i < 10; i++) {
    const charIndex = ENCODING.indexOf(id[i]!);
    if (charIndex === -1) {
      throw new Error(`Invalid ULID character: ${id[i]}`);
    }
    time = time * 32 + charIndex;
  }
  return time;
}

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

export function isValidUlid(id: string): boolean {
  return ULID_PATTERN.test(id);
}
