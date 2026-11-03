import Image from "next/image";
import drawings from "../lib/plan-drawings.json";
import { withBasePath } from "../lib/paths";

export function PlanArtwork({ image, title, width, height, loading = "lazy", className = "" }: { image: string; title: string; width: number; height: number; loading?: "eager" | "lazy"; className?: string }) {
  const drawing = drawings[image as keyof typeof drawings];
  if (!drawing) return <Image src={withBasePath(image)} alt={title} width={width} height={height} unoptimized loading={loading} className={className} />;
  return <svg className={`plan-artwork ${className}`} width={drawing.width} height={drawing.height} viewBox={`0 0 ${drawing.width} ${drawing.height}`} role="img" aria-label={title} data-source={image} data-localized="ru">
    <g stroke="#252528">{drawing.paths.map((path, index) => <path key={index} d={path.d} fill={path.fill} strokeWidth={path.strokeWidth} />)}{drawing.circles.map((circle, index) => <circle key={index} cx={circle.cx} cy={circle.cy} r={circle.r} fill="none" strokeWidth={.85} />)}</g>
    <g fill="var(--ink)" className="plan-labels">{drawing.labels.map((label, index) => <text key={index} x={label.x} y={label.y} textAnchor={label.anchor as "middle" | "start"} fontSize={label.size}>{label.text}</text>)}</g>
  </svg>;
}
