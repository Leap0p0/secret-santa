import { ImageResponse } from "next/og";

export const alt = "Secret Santa - BTS NDRC 2026";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Aperçu affiché quand on colle le lien dans WhatsApp / Messenger.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 20% 0%, #8f0f25 0%, #0a2a1f 55%, #04100c 100%)",
          color: "#f8f4ec",
          fontFamily: "serif",
        }}
      >
        <div style={{ fontSize: 120 }}>🎁</div>
        <div style={{ fontSize: 96, fontWeight: 700, marginTop: 10 }}>Secret Santa</div>
        <div style={{ fontSize: 48, color: "#f5dfa4", marginTop: 6 }}>BTS NDRC 2026</div>
        <div style={{ fontSize: 28, color: "#d8b062", marginTop: 30, letterSpacing: 6, textTransform: "uppercase" }}>
          Opération prospection de Noël
        </div>
      </div>
    ),
    size,
  );
}
