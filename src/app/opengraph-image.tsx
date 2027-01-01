import { ImageResponse } from "next/og";

export const alt = "Vansh Rathod | Portfolio";
export const size = {
  width: 1200,
  height: 630,
};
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
          justifyContent: "center",
          padding: "88px",
          backgroundColor: "#10151b",
          color: "#f4f7ef",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            color: "#b4ee63",
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 8,
            textTransform: "uppercase",
          }}
        >
          Portfolio
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 76,
            fontWeight: 700,
            letterSpacing: -3,
          }}
        >
          Vansh Rathod
        </div>
        <div
          style={{
            marginTop: 18,
            color: "#aab4bd",
            fontSize: 30,
          }}
        >
          Software developer · Projects · Creative work
        </div>
        <div
          style={{
            position: "absolute",
            right: 88,
            bottom: 76,
            width: 220,
            height: 4,
            backgroundColor: "#b4ee63",
          }}
        />
      </div>
    ),
    size,
  );
}
