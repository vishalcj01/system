export const metadata = {
  title: 'VoxYZ Agent World Dashboard',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', margin: '1.5rem' }}>{children}</body>
    </html>
  );
}
