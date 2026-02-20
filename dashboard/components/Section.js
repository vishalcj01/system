export default function Section({ title, children }) {
  return <section style={{ marginBottom: 20 }}><h2>{title}</h2>{children}</section>;
}
