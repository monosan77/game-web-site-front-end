// CloudFront-Viewer-Address（"198.51.100.10:46532" や "2001:db8::1:46532"）から IP アドレスの部分を取り出す。
// 最後の「:」のあとはポート番号
export function ipFromViewerAddress(viewerAddress: string | null): string | null {
  if (!viewerAddress) {
    return null;
  }
  const separator = viewerAddress.lastIndexOf(":");
  const ip = separator > 0 ? viewerAddress.slice(0, separator) : "";
  return ip || null;
}
