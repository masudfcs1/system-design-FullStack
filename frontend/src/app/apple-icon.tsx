import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#09090b",
          borderRadius: 40,
        }}
      >
        <svg
          width="116"
          height="116"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.5 7.5C4.5 5.84315 5.84315 4.5 7.5 4.5H19.5V8.5H8.5V10.5H16.5C18.1569 10.5 19.5 11.8431 19.5 13.5V16.5C19.5 18.1569 18.1569 19.5 16.5 19.5H4.5V15.5H15.5V13.5H7.5C5.84315 13.5 4.5 12.1569 4.5 10.5V7.5Z"
            fill="#fafafa"
          />
          <rect x="4.5" y="15.5" width="4" height="4" rx="1" fill="#2563eb" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
