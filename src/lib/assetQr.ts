export function getAssetQrUrl(assetId: string) {
  const appUrl = import.meta.env.VITE_PUBLIC_APP_URL?.replace(/\/+$/, "");
  const origin = appUrl || window.location.origin;
  return `${origin}/asset-qr/${assetId}`;
}
