import { ImageResponse } from "next/og";

export const alt = "Amigo Oculto de Natal - Casa da Vovó";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px",
          background: "#fdfbf7",
          backgroundImage:
            "radial-gradient(circle at 20px 20px, #efe5d5 2px, transparent 0)",
          backgroundSize: "40px 40px",
          color: "#292524",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", height: 16, width: "100%", position: "absolute", top: 0, left: 0, background: "linear-gradient(90deg,#c85a32,#f59e0b,#4a6b53)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 24 }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: "#4a6b53", letterSpacing: 2 }}>🎄 NATAL NA CASA DA VOVÓ</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 78, fontWeight: 800, lineHeight: 1.05 }}>
            <span>Amigo Oculto</span>
            <span style={{ color: "#c85a32" }}>da Família</span>
          </div>
          <div style={{ display: "flex", fontSize: 32, color: "#57534e", maxWidth: 760 }}>
            Escolha seu nome, coloque seu email e receba seu amigo secreto em segredo.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          <div style={{ display: "flex", padding: "16px 24px", borderRadius: 999, background: "#c85a32", color: "white", fontSize: 26, fontWeight: 700 }}>🎁 Raspe e descubra</div>
          <div style={{ display: "flex", padding: "16px 24px", borderRadius: 999, background: "#e1ebe3", color: "#3a5542", fontSize: 26, fontWeight: 700 }}>✉️ Segredo por email</div>
        </div>
      </div>
    ),
    size,
  );
}
