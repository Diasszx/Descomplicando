import * as React from 'react';

/**
 * Ilustração vetorial decorativa e leve para o Hero Banner do Tera:
 * ondas sonoras, microfone estilizado, controle lúdico e balões de voz
 * combinando azul petróleo/ciano com a paleta quente (coral, âmbar e pêssego)
 * usando exclusivamente tokens semânticos CSS.
 */
export const HeroIllustration: React.FC = () => (
  <svg
    viewBox="0 0 360 156"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="pointer-events-none select-none h-full w-auto max-w-[340px]"
  >
    {/* Ondas sonoras fluidas de fundo */}
    <path
      d="M0 98C48 56 92 132 146 86C198 42 252 126 308 74C328 56 346 60 360 66"
      stroke="hsl(var(--highlight) / 0.48)"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M12 114C66 80 112 142 168 96C220 52 270 132 328 84C342 72 352 72 360 76"
      stroke="hsl(var(--warm-amber) / 0.72)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M28 74C78 44 128 112 184 72C236 34 282 104 342 52"
      stroke="hsl(var(--warm-coral) / 0.45)"
      strokeWidth="1.75"
      strokeLinecap="round"
    />

    {/* Halo sutil quente + frio atrás do microfone */}
    <circle cx="176" cy="78" r="62" fill="hsl(var(--warm-coral) / 0.16)" />
    <circle cx="176" cy="78" r="46" fill="hsl(var(--highlight) / 0.18)" />

    {/* Microfone terapêutico estilizado */}
    <rect
      x="160"
      y="30"
      width="32"
      height="58"
      rx="16"
      fill="hsl(var(--primary-foreground) / 0.94)"
    />
    <rect x="166" y="42" width="20" height="3.5" rx="1.75" fill="hsl(var(--primary) / 0.45)" />
    <rect x="166" y="51" width="20" height="3.5" rx="1.75" fill="hsl(var(--warm-coral) / 0.72)" />
    <rect x="166" y="60" width="20" height="3.5" rx="1.75" fill="hsl(var(--primary) / 0.45)" />
    <path
      d="M148 70C148 85.464 160.536 98 176 98C191.464 98 204 85.464 204 70"
      stroke="hsl(var(--warm-amber))"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <line
      x1="176"
      y1="98"
      x2="176"
      y2="122"
      stroke="hsl(var(--highlight))"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <line
      x1="158"
      y1="122"
      x2="194"
      y2="122"
      stroke="hsl(var(--warm-peach) / 0.92)"
      strokeWidth="4"
      strokeLinecap="round"
    />

    {/* Balão de fala com ondas sonoras à direita */}
    <rect
      x="222"
      y="28"
      width="68"
      height="42"
      rx="14"
      fill="hsl(var(--warm-peach) / 0.18)"
      stroke="hsl(var(--warm-amber) / 0.55)"
      strokeWidth="1.5"
    />
    <path
      d="M236 49H244L249 38L256 60L262 44L267 49H276"
      stroke="hsl(var(--warm-amber))"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Controle de jogo minimalista à esquerda inferior */}
    <g transform="translate(64, 88) rotate(-10)">
      <rect
        x="0"
        y="0"
        width="68"
        height="40"
        rx="16"
        fill="hsl(var(--primary-foreground) / 0.2)"
        stroke="hsl(var(--warm-peach) / 0.55)"
        strokeWidth="1.5"
      />
      <path
        d="M20 13V27M13 20H27"
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="46" cy="17" r="3.5" fill="hsl(var(--warm-coral))" />
      <circle cx="54" cy="23" r="3.5" fill="hsl(var(--warm-amber))" />
    </g>

    {/* Estrelas e elementos geométricos sutis */}
    <path
      d="M114 26L117.5 34.5L126 38L117.5 41.5L114 50L110.5 41.5L102 38L110.5 34.5L114 26Z"
      fill="hsl(var(--warm-amber))"
    />
    <path
      d="M294 94L296.5 100.5L303 103L296.5 105.5L294 112L291.5 105.5L285 103L291.5 100.5L294 94Z"
      fill="hsl(var(--warm-coral))"
    />
    <circle cx="242" cy="112" r="5" fill="hsl(var(--warm-peach) / 0.65)" />
    <circle cx="64" cy="54" r="3.5" fill="hsl(var(--warm-amber) / 0.85)" />
    <rect
      x="308"
      y="30"
      width="10"
      height="10"
      rx="3"
      transform="rotate(24 308 30)"
      stroke="hsl(var(--highlight) / 0.72)"
      strokeWidth="1.5"
    />
  </svg>
);
