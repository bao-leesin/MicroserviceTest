import SHA256 from "crypto-js/sha256";

export function encryptString(str: string) {
  return SHA256(str).toString().toUpperCase();
}
