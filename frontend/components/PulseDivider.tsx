export default function PulseDivider({ color = "#2DD4BF" }: { color?: string }) {
  return (
    <svg
      className="pulse-divider"
      viewBox="0 0 400 24"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <polyline
        points="0,12 120,12 140,3 155,21 170,12 400,12"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
