import "./globals.css";
import "@fontsource/nunito-sans/800.css";
import "@fontsource/barlow-condensed/900-italic.css";
import "@fontsource/racing-sans-one";
export const metadata = {
  title: "Wake Rush | Powerboat Racing",
  description: "Take on 100 powerboat time trials across ten coastlines.",
  other: { "google-adsense-account": "ca-pub-7346141027210206" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
