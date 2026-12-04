import { ImageResponse } from "next/og"

export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#112F4A",
          color: "#F48A8A",
          fontSize: 20,
          borderRadius: 16,
        }}
      >
        C
      </div>
    ),
    { ...size },
  )
}
