import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #c85a32, #f59e0b, #4a6b53)",
          borderRadius: 112,
        }}
      >
        <div
          style={{
            width: 420,
            height: 420,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#fdfbf7",
            borderRadius: 96,
            fontSize: 250,
          }}
        >
          🎁
        </div>
      </div>
    ),
    size,
  );
}
