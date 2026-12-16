import type { Course } from '../types';

interface CourseSubjectArtworkProps {
  course: Pick<Course, 'slug' | 'title' | 'category' | 'technology' | 'skills'>;
  className?: string;
}

/**
 * Bespoke 16:9 vector engineering schematics for subjects without a raster cover
 * (and resilient fallback if an external/local cover ever fails to load).
 * Every subject renders its own unmistakable domain diagram in Crimson + Obsidian + White.
 */
export function CourseSubjectArtwork({ course, className = '' }: CourseSubjectArtworkProps) {
  const slug = course.slug.toLowerCase();

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#09090B] select-none ${className}`}
      role="img"
      aria-label={`${course.title} subject illustration`}
    >
      <svg
        viewBox="0 0 640 360"
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`glow-${slug}`} cx="78%" cy="22%" r="65%">
            <stop offset="0%" stopColor="#DC2626" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#7F1D1D" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
          </radialGradient>
          <pattern id={`grid-${slug}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.045"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect width="640" height="360" fill="#09090B" />
        <rect width="640" height="360" fill={`url(#grid-${slug})`} />
        <rect width="640" height="360" fill={`url(#glow-${slug})`} />

        {renderSubjectScene(slug, course)}
      </svg>
    </div>
  );
}

function renderSubjectScene(
  slug: string,
  course: Pick<Course, 'slug' | 'title' | 'category' | 'technology' | 'skills'>
) {
  // 1. Operating Systems & Concurrency — CPU Scheduler Gantt + Virtual Memory Page Table
  if (slug === 'cse-operating-systems') {
    return (
      <g>
        {/* Top CPU Scheduler Gantt Bar */}
        <text x="56" y="76" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          CPU SCHEDULER · ROUND ROBIN (q = 2ms)
        </text>
        <rect x="56" y="92" width="528" height="58" rx="10" fill="#121215" stroke="#27272A" />
        <rect x="68" y="104" width="118" height="34" rx="6" fill="#B91C1C" />
        <text x="127" y="125" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">
          P1 · 0–2ms
        </text>
        <rect x="194" y="104" width="118" height="34" rx="6" fill="#27272A" stroke="#52525B" />
        <text x="253" y="125" textAnchor="middle" fill="#F4F4F5" fontSize="13" fontWeight="600" fontFamily="monospace">
          P2 · 2–4ms
        </text>
        <rect x="320" y="104" width="118" height="34" rx="6" fill="#991B1B" />
        <text x="379" y="125" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">
          P3 · 4–6ms
        </text>
        <rect x="446" y="104" width="126" height="34" rx="6" fill="#18181B" stroke="#DC2626" strokeDasharray="4 3" />
        <text x="509" y="125" textAnchor="middle" fill="#F87171" fontSize="12" fontWeight="600" fontFamily="monospace">
          CTX SWITCH
        </text>

        {/* Bottom Virtual Memory Page Table -> Physical Frames */}
        <text x="56" y="190" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          VIRTUAL MEMORY · PAGE TRANSLATION
        </text>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(56, ${204 + i * 36})`}>
            <rect width="160" height="28" rx="6" fill="#141417" stroke="#27272A" />
            <text x="14" y="18" fill="#E4E4E7" fontSize="12" fontFamily="monospace">
              VPN 0x0{i + 1}
            </text>
            <text x="146" y="18" textAnchor="end" fill="#F87171" fontSize="11" fontFamily="monospace">
              RWX
            </text>
            <path
              d={`M 164 14 C 215 14, 235 ${i === 1 ? -10 : 14}, 288 14`}
              fill="none"
              stroke={i === 0 ? '#DC2626' : '#52525B'}
              strokeWidth={i === 0 ? 2 : 1.5}
            />
            <circle cx="288" cy="14" r="3.5" fill={i === 0 ? '#DC2626' : '#A1A1AA'} />
            <rect x="296" y="0" width="232" height="28" rx="6" fill={i === 0 ? '#1C090A' : '#141417'} stroke={i === 0 ? '#B91C1C' : '#27272A'} />
            <text x="312" y="18" fill="#FFFFFF" fontSize="12" fontFamily="monospace">
              RAM FRAME 0x4{i + 2}A0
            </text>
            <text x="514" y="18" textAnchor="end" fill={i === 0 ? '#F87171' : '#A1A1AA'} fontSize="11" fontFamily="monospace">
              {i === 0 ? 'TLB HIT' : 'MAPPED'}
            </text>
          </g>
        ))}
      </g>
    );
  }

  // 2. Generative AI & LLM Engineering — Transformer Attention Matrix + RAG Vector Bridge
  if (slug === 'aiml-generative-ai-llms') {
    const weights = [
      [0.92, 0.25, 0.14, 0.41],
      [0.31, 0.88, 0.56, 0.19],
      [0.18, 0.44, 0.95, 0.63],
      [0.22, 0.17, 0.58, 0.91],
    ];
    return (
      <g>
        <text x="56" y="68" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          SELF-ATTENTION MATRIX · RAG PIPELINE
        </text>

        {/* Left: Attention Heatmap */}
        <rect x="56" y="86" width="232" height="218" rx="12" fill="#121215" stroke="#27272A" />
        <text x="74" y="112" fill="#F4F4F5" fontSize="12" fontWeight="600" fontFamily="monospace">
          Q · Kᵀ / √d_k
        </text>
        {weights.map((row, r) =>
          row.map((val, c) => (
            <g key={`${r}-${c}`} transform={`translate(${74 + c * 49}, ${126 + r * 40})`}>
              <rect
                width="42"
                height="32"
                rx="6"
                fill="#DC2626"
                fillOpacity={Math.max(0.12, val * 0.88)}
                stroke="#FFFFFF"
                strokeOpacity="0.1"
              />
              <text
                x="21"
                y="20"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11"
                fontFamily="monospace"
              >
                {val.toFixed(2)}
              </text>
            </g>
          ))
        )}

        {/* Connectors */}
        <path d="M 288 156 L 348 156" stroke="#DC2626" strokeWidth="2" />
        <path d="M 288 232 L 348 232" stroke="#52525B" strokeWidth="1.5" strokeDasharray="5 4" />

        {/* Right: Vector DB & Grounded Output */}
        <rect x="352" y="86" width="232" height="96" rx="12" fill="#160A0B" stroke="#B91C1C" />
        <text x="370" y="114" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          VECTOR RETRIEVAL (TOP-K)
        </text>
        <text x="370" y="138" fill="#FFFFFF" fontSize="13" fontFamily="monospace">
          [0.84, -0.12, 0.59, ...]
        </text>
        <text x="370" y="162" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          cosine_sim = 0.94 · grounded
        </text>

        <rect x="352" y="200" width="232" height="104" rx="12" fill="#121215" stroke="#27272A" />
        <text x="370" y="228" fill="#E4E4E7" fontSize="11" fontWeight="700" fontFamily="monospace">
          STRUCTURED TOOL AGENT
        </text>
        <rect x="370" y="242" width="196" height="22" rx="4" fill="#1E1E22" />
        <text x="380" y="257" fill="#F87171" fontSize="11" fontFamily="monospace">
          call: search_docs(query)
        </text>
        <rect x="370" y="270" width="152" height="20" rx="4" fill="#B91C1C" fillOpacity="0.25" />
        <text x="380" y="284" fill="#FFFFFF" fontSize="11" fontFamily="monospace">
          JSON Schema Verified
        </text>
      </g>
    );
  }

  // 3. NLP & Computer Vision — Vision Bounding Box Grid + Token Stream
  if (slug === 'aiml-nlp-computer-vision') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          MULTIMODAL PERCEPTION · VISION + NLP
        </text>

        {/* Vision Detection Viewport */}
        <rect x="56" y="84" width="320" height="218" rx="12" fill="#111114" stroke="#27272A" />
        {/* Stylized isometric wireframe objects inside viewport */}
        <polygon points="122,226 164,196 206,226 164,256" fill="#1C1C22" stroke="#52525B" strokeWidth="1.5" />
        <polygon points="164,196 164,142 206,172 206,226" fill="#23232A" stroke="#52525B" strokeWidth="1.5" />
        <polygon points="122,226 122,172 164,142 164,196" fill="#17171C" stroke="#52525B" strokeWidth="1.5" />

        {/* Primary Crimson Bounding Box */}
        <rect x="104" y="128" width="124" height="142" rx="4" fill="#DC2626" fillOpacity="0.08" stroke="#DC2626" strokeWidth="2" />
        <rect x="104" y="106" width="124" height="22" rx="4" fill="#B91C1C" />
        <text x="112" y="121" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace">
          object · 0.98
        </text>

        {/* Secondary Detection Box */}
        <circle cx="298" cy="196" r="34" fill="#1B1B20" stroke="#71717A" strokeWidth="1.5" />
        <rect x="252" y="150" width="92" height="92" rx="4" fill="none" stroke="#F4F4F5" strokeWidth="1.5" strokeDasharray="5 3" />
        <rect x="252" y="130" width="84" height="20" rx="4" fill="#27272A" />
        <text x="260" y="144" fill="#F4F4F5" fontSize="10" fontFamily="monospace">
          IoU 0.91
        </text>

        {/* Right: NLP Token Pipeline */}
        <rect x="396" y="84" width="188" height="218" rx="12" fill="#121215" stroke="#27272A" />
        <text x="414" y="112" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          NLP TOKENIZER
        </text>
        {['[CLS]', 'detect', 'object', 'vector', '[SEP]'].map((tok, i) => (
          <g key={tok} transform={`translate(414, ${126 + i * 32})`}>
            <rect
              width="152"
              height="24"
              rx="5"
              fill={i === 1 || i === 2 ? '#1F0A0C' : '#18181B'}
              stroke={i === 1 || i === 2 ? '#B91C1C' : '#27272A'}
            />
            <text x="10" y="16" fill="#FFFFFF" fontSize="11" fontFamily="monospace">
              {tok}
            </text>
            <text x="142" y="16" textAnchor="end" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
              #{101 + i * 37}
            </text>
          </g>
        ))}
      </g>
    );
  }

  // 4. Data Science & Applied Statistics — Bell Curve + Confidence Interval Shading
  if (slug === 'ds-statistics-probability') {
    return (
      <g>
        <text x="56" y="68" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          NORMAL DISTRIBUTION · 95% CONFIDENCE INTERVAL
        </text>

        {/* Axes */}
        <line x1="64" y1="276" x2="576" y2="276" stroke="#52525B" strokeWidth="1.5" />
        <line x1="320" y1="92" x2="320" y2="276" stroke="#71717A" strokeWidth="1.2" strokeDasharray="5 4" />

        {/* Shaded 95% CI Region under Gaussian */}
        <path
          d="M 192 276 L 192 224 C 232 198, 266 106, 320 106 C 374 106, 408 198, 448 224 L 448 276 Z"
          fill="#DC2626"
          fillOpacity="0.24"
        />

        {/* Full Normal Curve */}
        <path
          d="M 76 274 C 136 272, 168 250, 196 220 C 236 178, 268 106, 320 106 C 372 106, 404 178, 444 220 C 472 250, 504 272, 564 274"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Sigma Markers */}
        {[
          { x: 140, label: '-2σ' },
          { x: 230, label: '-1σ' },
          { x: 320, label: 'μ = 0' },
          { x: 410, label: '+1σ' },
          { x: 500, label: '+2σ' },
        ].map((tick) => (
          <g key={tick.label}>
            <line x1={tick.x} y1="276" x2={tick.x} y2="284" stroke="#71717A" strokeWidth="1.5" />
            <text x={tick.x} y="302" textAnchor="middle" fill="#A1A1AA" fontSize="12" fontFamily="monospace">
              {tick.label}
            </text>
          </g>
        ))}

        {/* Highlight Callout Box */}
        <rect x="412" y="96" width="164" height="62" rx="10" fill="#141417" stroke="#B91C1C" />
        <text x="428" y="120" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          A/B HYPOTHESIS TEST
        </text>
        <text x="428" y="142" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">
          p = 0.014 &lt; α
        </text>
      </g>
    );
  }

  // 5. Linux & Systems Administration — Dark Shell Terminal Window
  if (slug === 'csa-linux-systems') {
    return (
      <g>
        {/* Terminal Frame */}
        <rect x="52" y="48" width="536" height="264" rx="12" fill="#101013" stroke="#27272A" strokeWidth="1.5" />
        <rect x="52" y="48" width="536" height="36" rx="12" fill="#18181C" />
        <circle cx="76" cy="66" r="5" fill="#DC2626" />
        <circle cx="94" cy="66" r="5" fill="#52525B" />
        <circle cx="112" cy="66" r="5" fill="#3F3F46" />
        <text x="320" y="70" textAnchor="middle" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          admin@tech-server: ~ (bash)
        </text>

        <text x="74" y="114" fill="#F87171" fontSize="13" fontWeight="700" fontFamily="monospace">
          $ chmod 755 deploy.sh &amp;&amp; ls -l deploy.sh
        </text>
        <text x="74" y="138" fill="#E4E4E7" fontSize="12.5" fontFamily="monospace">
          -rwxr-xr-x 1 root ops 2048 Dec 15 deploy.sh
        </text>

        <text x="74" y="176" fill="#F87171" fontSize="13" fontWeight="700" fontFamily="monospace">
          $ systemctl status api-gateway.service
        </text>
        <text x="74" y="200" fill="#FFFFFF" fontSize="12.5" fontFamily="monospace">
          Active: active (running) · PID 1482 · mem 42.1M
        </text>

        <text x="74" y="238" fill="#F87171" fontSize="13" fontWeight="700" fontFamily="monospace">
          $ ps aux | grep worker | wc -l
        </text>
        <text x="74" y="262" fill="#E4E4E7" fontSize="12.5" fontFamily="monospace">
          4 active worker processes · SSH key auth enabled
        </text>
        <rect x="74" y="278" width="10" height="16" fill="#DC2626" />
      </g>
    );
  }

  // 6. IoT & Microcontroller Systems — ESP32 Board + MQTT Telemetry Waves
  if (slug === 'ece-iot-microcontrollers') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          ESP32 EDGE NODE · I2C / SPI / MQTT TELEMETRY
        </text>

        {/* Microcontroller PCB Board */}
        <rect x="64" y="102" width="188" height="172" rx="12" fill="#141418" stroke="#B91C1C" strokeWidth="1.8" />
        {/* Pins left & right */}
        {[0, 1, 2, 3, 4, 5].map((p) => (
          <g key={p}>
            <rect x="52" y={122 + p * 23} width="12" height="8" rx="2" fill="#A1A1AA" />
            <rect x="252" y={122 + p * 23} width="12" height="8" rx="2" fill="#A1A1AA" />
          </g>
        ))}
        <rect x="106" y="138" width="104" height="96" rx="8" fill="#09090B" stroke="#3F3F46" />
        <text x="158" y="178" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="monospace">
          ESP32
        </text>
        <text x="158" y="200" textAnchor="middle" fill="#F87171" fontSize="11" fontFamily="monospace">
          3.3V · ADC · WiFi
        </text>

        {/* Wireless Telemetry Arcs */}
        <path d="M 296 154 A 52 52 0 0 1 296 222" fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 318 134 A 78 78 0 0 1 318 242" fill="none" stroke="#DC2626" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
        <path d="M 340 116 A 104 104 0 0 1 340 260" fill="none" stroke="#DC2626" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" />

        {/* MQTT Broker & Edge Sensor Cards */}
        <rect x="384" y="102" width="200" height="76" rx="10" fill="#141418" stroke="#27272A" />
        <text x="402" y="128" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          MQTT TOPIC · QoS 1
        </text>
        <text x="402" y="152" fill="#FFFFFF" fontSize="13" fontFamily="monospace">
          sensors/lab/temp
        </text>

        <rect x="384" y="198" width="200" height="76" rx="10" fill="#180A0C" stroke="#B91C1C" />
        <text x="402" y="224" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          ADC CALIBRATED PAYLOAD
        </text>
        <text x="402" y="250" fill="#FFFFFF" fontSize="15" fontWeight="700" fontFamily="monospace">
          1.65V · 24.8°C
        </text>
      </g>
    );
  }

  // 7. Digital Logic & VLSI Design — Logic Gates + RTL Clock Waveform
  if (slug === 'ece-digital-vlsi') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          RTL VERILOG · HALF-ADDER &amp; CLOCK WAVEFORM
        </text>

        {/* Inputs A & B */}
        <text x="64" y="124" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">A</text>
        <text x="64" y="172" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">B</text>
        <line x1="84" y1="120" x2="176" y2="120" stroke="#F4F4F5" strokeWidth="2" />
        <line x1="84" y1="168" x2="176" y2="168" stroke="#F4F4F5" strokeWidth="2" />

        {/* XOR Gate Block */}
        <rect x="176" y="96" width="116" height="54" rx="10" fill="#190A0B" stroke="#DC2626" strokeWidth="2" />
        <text x="234" y="128" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="700" fontFamily="monospace">
          XOR (A^B)
        </text>
        <line x1="292" y1="123" x2="366" y2="123" stroke="#DC2626" strokeWidth="2" />
        <text x="376" y="128" fill="#F87171" fontSize="13" fontWeight="700" fontFamily="monospace">SUM</text>

        {/* AND Gate Block */}
        <path d="M 124 120 L 124 198 L 176 198" fill="none" stroke="#71717A" strokeWidth="1.5" />
        <path d="M 144 168 L 144 222 L 176 222" fill="none" stroke="#71717A" strokeWidth="1.5" />
        <rect x="176" y="182" width="116" height="54" rx="10" fill="#141418" stroke="#52525B" strokeWidth="1.8" />
        <text x="234" y="214" textAnchor="middle" fill="#E4E4E7" fontSize="14" fontWeight="700" fontFamily="monospace">
          AND (A&amp;B)
        </text>
        <line x1="292" y1="209" x2="366" y2="209" stroke="#A1A1AA" strokeWidth="2" />
        <text x="376" y="214" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">CARRY</text>

        {/* Bottom Digital Clock Timing Waveform */}
        <rect x="56" y="254" width="528" height="62" rx="10" fill="#111114" stroke="#27272A" />
        <text x="74" y="289" fill="#A1A1AA" fontSize="11" fontFamily="monospace">CLK</text>
        <polyline
          points="116,300 156,300 156,270 206,270 206,300 256,300 256,270 306,270 306,300 356,300 356,270 406,270 406,300 456,300 456,270 506,270 506,300 564,300"
          fill="none"
          stroke="#DC2626"
          strokeWidth="2.2"
        />
      </g>
    );
  }

  // 8. Software Architecture & System Design — Distributed Microservices + Cache + Sharded DB
  if (slug === 'it-system-design') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          DISTRIBUTED ARCHITECTURE · HIGH AVAILABILITY
        </text>

        {/* Client / CDN */}
        <rect x="52" y="148" width="96" height="68" rx="10" fill="#141418" stroke="#52525B" />
        <text x="100" y="178" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          EDGE CDN
        </text>
        <text x="100" y="198" textAnchor="middle" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
          1.2K QPS
        </text>

        {/* Arrow -> LB */}
        <line x1="148" y1="182" x2="188" y2="182" stroke="#DC2626" strokeWidth="2" />

        {/* Load Balancer */}
        <rect x="190" y="138" width="112" height="88" rx="10" fill="#1C090B" stroke="#DC2626" strokeWidth="2" />
        <text x="246" y="176" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          LOAD
        </text>
        <text x="246" y="194" textAnchor="middle" fill="#F87171" fontSize="12" fontWeight="700" fontFamily="monospace">
          BALANCER
        </text>

        {/* Fanout lines */}
        <line x1="302" y1="164" x2="352" y2="122" stroke="#DC2626" strokeWidth="1.8" />
        <line x1="302" y1="182" x2="352" y2="182" stroke="#71717A" strokeWidth="1.5" />
        <line x1="302" y1="200" x2="352" y2="242" stroke="#71717A" strokeWidth="1.5" />

        {/* Microservices */}
        {['API POD 1', 'API POD 2', 'QUEUE WORKER'].map((svc, idx) => (
          <g key={svc} transform={`translate(352, ${96 + idx * 60})`}>
            <rect width="112" height="48" rx="8" fill="#141418" stroke={idx === 0 ? '#B91C1C' : '#27272A'} />
            <text x="56" y="29" textAnchor="middle" fill="#F4F4F5" fontSize="11" fontWeight="600" fontFamily="monospace">
              {svc}
            </text>
          </g>
        ))}

        {/* Lines to Cache & Sharded DB */}
        <line x1="464" y1="120" x2="500" y2="132" stroke="#DC2626" strokeWidth="1.8" />
        <line x1="464" y1="182" x2="500" y2="228" stroke="#71717A" strokeWidth="1.5" />

        <rect x="500" y="100" width="92" height="68" rx="10" fill="#180A0C" stroke="#B91C1C" />
        <text x="546" y="130" textAnchor="middle" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          REDIS
        </text>
        <text x="546" y="148" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontFamily="monospace">
          CACHE HIT
        </text>

        <rect x="500" y="192" width="92" height="74" rx="10" fill="#141418" stroke="#52525B" />
        <text x="546" y="224" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace">
          SHARD DB
        </text>
        <text x="546" y="244" textAnchor="middle" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
          REPLICA
        </text>
      </g>
    );
  }

  // 9. Git, Automated Testing & Agile — Branching Commit DAG + CI Unit Test Gates
  if (slug === 'it-git-testing-agile') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          GIT WORKFLOW · FEATURE BRANCH &amp; CI TESTS
        </text>

        {/* Main Branch Line */}
        <line x1="88" y1="148" x2="544" y2="148" stroke="#FFFFFF" strokeWidth="3" />
        <text x="88" y="122" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          main
        </text>

        {/* Feature Branch Curve */}
        <path
          d="M 184 148 C 216 148, 224 230, 260 230 L 408 230 C 444 230, 452 148, 484 148"
          fill="none"
          stroke="#DC2626"
          strokeWidth="3"
        />
        <text x="260" y="264" fill="#F87171" fontSize="12" fontWeight="700" fontFamily="monospace">
          feat/unit-tests
        </text>

        {/* Commits on main */}
        {[104, 184, 484, 544].map((cx, i) => (
          <circle
            key={cx}
            cx={cx}
            cy={148}
            r="10"
            fill={i === 2 ? '#B91C1C' : '#09090B'}
            stroke="#FFFFFF"
            strokeWidth="3"
          />
        ))}

        {/* Commits on feature */}
        {[276, 344, 408].map((cx) => (
          <circle key={cx} cx={cx} cy={230} r="9" fill="#09090B" stroke="#DC2626" strokeWidth="3" />
        ))}

        {/* CI Pass Card */}
        <rect x="424" y="78" width="158" height="44" rx="8" fill="#180A0C" stroke="#B91C1C" />
        <text x="440" y="105" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          CI: 24/24 PASSED
        </text>
      </g>
    );
  }

  // 10. C++ Programming Masterclass — Stack/Heap Memory, Pointers, RAII smart_ptr & STL Vector
  if (slug === 'cpp-programming-masterclass') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          C++17 MEMORY &amp; STL · POINTERS · UNIQUE_PTR · VECTOR&lt;T&gt;
        </text>

        {/* Left: Stack Frame & References/Pointers */}
        <rect x="52" y="86" width="212" height="218" rx="12" fill="#121215" stroke="#27272A" />
        <text x="70" y="114" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          STACK FRAME (main)
        </text>
        <rect x="70" y="128" width="176" height="44" rx="7" fill="#18181B" stroke="#52525B" />
        <text x="82" y="147" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
          int* ptr = &amp;score
        </text>
        <text x="82" y="164" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          0x7ffee4b0 -&gt; 98
        </text>

        <rect x="70" y="184" width="176" height="44" rx="7" fill="#1D0A0C" stroke="#DC2626" />
        <text x="82" y="203" fill="#F87171" fontSize="10" fontFamily="monospace">
          std::unique_ptr&lt;Node&gt;
        </text>
        <text x="82" y="220" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          RAII · auto-freed
        </text>

        <rect x="70" y="240" width="176" height="44" rx="7" fill="#141418" stroke="#3F3F46" />
        <text x="82" y="259" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
          template &lt;typename T&gt;
        </text>
        <text x="82" y="276" fill="#E4E4E7" fontSize="12" fontWeight="700" fontFamily="monospace">
          T clamp(T v, T hi)
        </text>

        {/* Pointer Arrows to Heap & STL Container */}
        <path d="M 246 150 C 288 150, 296 130, 336 130" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M 246 206 C 288 206, 296 244, 336 244" fill="none" stroke="#DC2626" strokeWidth="2.2" />

        {/* Right Top: Contiguous STL Vector Array */}
        <rect x="340" y="86" width="248" height="96" rx="12" fill="#121215" stroke="#27272A" />
        <text x="358" y="114" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="monospace">
          STL std::vector&lt;int&gt; (CONTIGUOUS HEAP)
        </text>
        {[12, 24, 36, 48].map((v, idx) => (
          <g key={v} transform={`translate(${358 + idx * 54}, 128)`}>
            <rect width="46" height="36" rx="6" fill={idx === 3 ? '#B91C1C' : '#18181B'} stroke={idx === 3 ? '#F87171' : '#3F3F46'} />
            <text x="23" y="22" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
              {v}
            </text>
          </g>
        ))}

        {/* Right Bottom: g++ C++17 Compilation Pipeline */}
        <rect x="340" y="200" width="248" height="104" rx="12" fill="#160A0B" stroke="#B91C1C" />
        <text x="358" y="228" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          G++ -STD=C++17 COMPILATION
        </text>
        <text x="358" y="254" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">
          main.cpp -&gt; ELF Binary
        </text>
        <text x="358" y="280" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          Zero-overhead abstractions · O(1) access
        </text>
      </g>
    );
  }

  // 11. HTML5 Mastery Course — Semantic DOM Landmark Hierarchy + HTML5 Markup Badge
  if (slug === 'html-mastery-course') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          HTML5 SEMANTIC DOM TREE · ARIA · CANVAS · FORMS
        </text>

        {/* Left: Browser Wireframe Document */}
        <rect x="52" y="84" width="308" height="222" rx="12" fill="#121215" stroke="#27272A" />
        <rect x="52" y="84" width="308" height="30" rx="12" fill="#18181C" />
        <circle cx="72" cy="99" r="4.5" fill="#DC2626" />
        <circle cx="88" cy="99" r="4.5" fill="#52525B" />
        <circle cx="104" cy="99" r="4.5" fill="#3F3F46" />
        <text x="206" y="103" textAnchor="middle" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
          &lt;!DOCTYPE html&gt; · index.html
        </text>

        {/* Semantic wireframe regions */}
        <rect x="68" y="126" width="276" height="32" rx="6" fill="#1C090B" stroke="#B91C1C" />
        <text x="82" y="146" fill="#FFFFFF" fontSize="11.5" fontWeight="700" fontFamily="monospace">
          &lt;header&gt; &amp; &lt;nav aria-label="Main"&gt;
        </text>

        <rect x="68" y="168" width="182" height="84" rx="6" fill="#18181C" stroke="#52525B" />
        <text x="80" y="190" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          &lt;main id="content"&gt;
        </text>
        <rect x="80" y="202" width="156" height="38" rx="4" fill="#111114" stroke="#3F3F46" />
        <text x="90" y="225" fill="#E4E4E7" fontSize="10.5" fontFamily="monospace">
          &lt;article&gt; + &lt;form&gt;
        </text>

        <rect x="260" y="168" width="84" height="84" rx="6" fill="#141418" stroke="#3F3F46" />
        <text x="302" y="214" textAnchor="middle" fill="#A1A1AA" fontSize="10.5" fontFamily="monospace">
          &lt;aside&gt;
        </text>

        <rect x="68" y="262" width="276" height="28" rx="6" fill="#141418" stroke="#27272A" />
        <text x="82" y="280" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          &lt;footer&gt; · WCAG 2.1 AA Landmarks
        </text>

        {/* Right: DOM Tree & Tag Badges */}
        <rect x="380" y="84" width="208" height="222" rx="12" fill="#121215" stroke="#27272A" />
        <text x="398" y="112" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          DOM OBJECT TREE
        </text>
        {[
          { tag: '<html> lang="en"', indent: 0, highlight: false },
          { tag: '<head> meta · title', indent: 14, highlight: false },
          { tag: '<body> landmarks', indent: 14, highlight: true },
          { tag: '<svg> & <canvas>', indent: 28, highlight: false },
          { tag: '<input required>', indent: 28, highlight: true },
        ].map((item, idx) => (
          <g key={item.tag} transform={`translate(${398 + item.indent}, ${126 + idx * 33})`}>
            <rect
              width={172 - item.indent}
              height="25"
              rx="5"
              fill={item.highlight ? '#1F0A0C' : '#18181B'}
              stroke={item.highlight ? '#DC2626' : '#3F3F46'}
            />
            <text x="10" y="16.5" fill="#FFFFFF" fontSize="10.5" fontFamily="monospace">
              {item.tag}
            </text>
          </g>
        ))}
      </g>
    );
  }

  // 12. CSS3 Mastery Course — Interactive Box Model + Flexbox & 2fr CSS Grid Layout
  if (slug === 'css-mastery-course') {
    return (
      <g>
        <text x="56" y="66" fill="#A1A1AA" fontSize="12" fontFamily="monospace" letterSpacing="1.2">
          CSS3 BOX MODEL · CASCADE · FLEXBOX · GRID (1fr 2fr 1fr)
        </text>

        {/* Left: Concentric Box Model Diagram */}
        <rect x="52" y="88" width="268" height="216" rx="12" fill="#121215" stroke="#27272A" />
        <text x="68" y="112" fill="#A1A1AA" fontSize="10.5" fontFamily="monospace">
          margin: 16px
        </text>
        <rect x="70" y="122" width="232" height="164" rx="8" fill="#18181B" stroke="#71717A" strokeDasharray="5 3" />
        <text x="84" y="140" fill="#F87171" fontSize="10.5" fontFamily="monospace">
          border: 2px solid #dc2626
        </text>
        <rect x="86" y="148" width="200" height="122" rx="6" fill="#1C090B" stroke="#DC2626" strokeWidth="2" />
        <text x="100" y="167" fill="#E4E4E7" fontSize="10.5" fontFamily="monospace">
          padding: 18px
        </text>
        <rect x="104" y="176" width="164" height="76" rx="6" fill="#B91C1C" />
        <text x="186" y="210" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700" fontFamily="monospace">
          CONTENT
        </text>
        <text x="186" y="230" textAnchor="middle" fill="#FEE2E2" fontSize="10.5" fontFamily="monospace">
          box-sizing: border-box
        </text>

        {/* Right: CSS Grid Tracks Preview */}
        <rect x="340" y="88" width="248" height="216" rx="12" fill="#121215" stroke="#27272A" />
        <text x="358" y="114" fill="#F87171" fontSize="11" fontWeight="700" fontFamily="monospace">
          grid-template-columns: 1fr 2fr
        </text>
        <rect x="358" y="128" width="212" height="32" rx="6" fill="#18181C" stroke="#52525B" />
        <text x="464" y="148" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="monospace">
          grid-area: header
        </text>

        <rect x="358" y="168" width="66" height="76" rx="6" fill="#141418" stroke="#3F3F46" />
        <text x="391" y="210" textAnchor="middle" fill="#A1A1AA" fontSize="11" fontFamily="monospace">
          1fr
        </text>

        <rect x="432" y="168" width="138" height="76" rx="6" fill="#1F0A0C" stroke="#DC2626" />
        <text x="501" y="204" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="monospace">
          2fr main
        </text>
        <text x="501" y="222" textAnchor="middle" fill="#F87171" fontSize="10" fontFamily="monospace">
          display: flex; gap
        </text>

        <rect x="358" y="252" width="212" height="34" rx="6" fill="#141418" stroke="#3F3F46" />
        <text x="464" y="273" textAnchor="middle" fill="#E4E4E7" fontSize="10.5" fontFamily="monospace">
          @media (min-width: 768px)
        </text>
      </g>
    );
  }

  // Generic crisp engineering blueprint fallback for any custom course
  return (
    <g>
      <rect x="56" y="76" width="528" height="208" rx="14" fill="#121215" stroke="#27272A" />
      <text x="84" y="122" fill="#F87171" fontSize="12" fontWeight="700" fontFamily="monospace" letterSpacing="1.2">
        {course.category.toUpperCase()} · {course.technology.toUpperCase()}
      </text>
      <text x="84" y="168" fill="#FFFFFF" fontSize="24" fontWeight="700" fontFamily="sans-serif">
        {course.title.slice(0, 32)}
      </text>
      <text x="84" y="210" fill="#A1A1AA" fontSize="13" fontFamily="monospace">
        {course.skills.slice(0, 3).join('  ·  ')}
      </text>
      <line x1="84" y1="240" x2="260" y2="240" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
