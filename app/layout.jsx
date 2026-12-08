import "./globals.css";

export const metadata = {
  title: "Sandesh Mail Console",
  description: "Private custom-domain email console for info@sandeshkadel.dev"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
