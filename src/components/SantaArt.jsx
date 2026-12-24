import React from 'react';

const EMBERS = [
  { left: '16%', delay: '0s', duration: '5.4s', size: 3.5 },
  { left: '28%', delay: '1.8s', duration: '6.2s', size: 2.5 },
  { left: '48%', delay: '0.9s', duration: '4.9s', size: 3.0 },
  { left: '66%', delay: '2.6s', duration: '5.8s', size: 2.2 },
  { left: '80%', delay: '1.3s', duration: '6.5s', size: 3.2 },
  { left: '38%', delay: '3.4s', duration: '5.2s', size: 2.0 },
];

/**
 * Richly shaded, painterly cozy fireside Santa Claus portrait panel
 * designed for the left column of the Big Star Finale modal.
 */
export function SantaArt({ className = '' }) {
  return (
    <div className={`santa-art-frame ${className}`.trim()}>
      <svg
        className="santa-art-svg"
        viewBox="0 0 300 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Cozy fireside Santa Claus holding a glowing golden Christmas star"
      >
        <defs>
          {/* Cozy dark timber cabin hearth backdrop */}
          <radialGradient id="sa-bg-glow" cx="28%" cy="66%" r="82%">
            <stop offset="0%" stopColor="#5a2b14" />
            <stop offset="38%" stopColor="#2c150c" />
            <stop offset="76%" stopColor="#160b08" />
            <stop offset="100%" stopColor="#0c0605" />
          </radialGradient>

          {/* Warm firelight ambient rim spill from left hearth */}
          <radialGradient id="sa-fire-bloom" cx="12%" cy="78%" r="65%">
            <stop offset="0%" stopColor="#ffaa4c" stopOpacity="0.42" />
            <stop offset="45%" stopColor="#d96b27" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Soft golden holiday bokeh orb */}
          <radialGradient id="sa-bokeh" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe5a3" stopOpacity="0.82" />
            <stop offset="55%" stopColor="#e3a44a" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#e3a44a" stopOpacity="0" />
          </radialGradient>

          {/* Deep velvet crimson Santa coat with firelight warmth on left */}
          <linearGradient id="sa-velvet-coat" x1="15%" y1="15%" x2="88%" y2="85%">
            <stop offset="0%" stopColor="#b0222c" />
            <stop offset="32%" stopColor="#86141d" />
            <stop offset="72%" stopColor="#590c13" />
            <stop offset="100%" stopColor="#35060b" />
          </linearGradient>

          {/* Velvet Santa hat gradient */}
          <linearGradient id="sa-velvet-hat" x1="18%" y1="8%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#ba2731" />
            <stop offset="45%" stopColor="#89151e" />
            <stop offset="100%" stopColor="#46090f" />
          </linearGradient>

          {/* Plush warm cream shearling fur trim */}
          <linearGradient id="sa-fur-trim" x1="10%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#faf0de" />
            <stop offset="52%" stopColor="#e3d0b3" />
            <stop offset="100%" stopColor="#aa8e6b" />
          </linearGradient>

          {/* Warm firelit skin tone */}
          <radialGradient id="sa-skin" cx="42%" cy="44%" r="58%">
            <stop offset="0%" stopColor="#f8ceb0" />
            <stop offset="60%" stopColor="#e4a883" />
            <stop offset="100%" stopColor="#b87654" />
          </radialGradient>

          {/* Soft rosy winter cheeks */}
          <radialGradient id="sa-cheek" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d95854" stopOpacity="0.56" />
            <stop offset="100%" stopColor="#d95854" stopOpacity="0" />
          </radialGradient>

          {/* Sculpted silver-white beard catching warm starlight */}
          <linearGradient id="sa-beard-main" x1="30%" y1="0%" x2="72%" y2="100%">
            <stop offset="0%" stopColor="#fff9ef" />
            <stop offset="46%" stopColor="#ece2d4" />
            <stop offset="82%" stopColor="#cbbca9" />
            <stop offset="100%" stopColor="#9c8a76" />
          </linearGradient>

          <linearGradient id="sa-beard-shadow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#dfd2c0" />
            <stop offset="100%" stopColor="#8d7a67" />
          </linearGradient>

          {/* Brushed antique brass for spectacles & buckle */}
          <linearGradient id="sa-brass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f6dc9c" />
            <stop offset="50%" stopColor="#c99c4e" />
            <stop offset="100%" stopColor="#7c5922" />
          </linearGradient>

          {/* Glowing golden Christmas star aura */}
          <radialGradient id="sa-star-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff5cf" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#f5c262" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#d4842a" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#d4842a" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="sa-star-gold" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#fff7d6" />
            <stop offset="45%" stopColor="#ecc068" />
            <stop offset="100%" stopColor="#a47429" />
          </linearGradient>

          {/* Dark spruce corner bough */}
          <linearGradient id="sa-spruce" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#16422f" />
            <stop offset="100%" stopColor="#071a12" />
          </linearGradient>

          {/* Soft vignette clip */}
          <clipPath id="sa-panel-clip">
            <rect x="0" y="0" width="300" height="340" rx="14" />
          </clipPath>

          <filter id="sa-soft-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g clipPath="url(#sa-panel-clip)">
          {/* Deep cozy cabin hearth background */}
          <rect width="300" height="340" fill="url(#sa-bg-glow)" />

          {/* Subtle timber cabin wall plank shadow lines */}
          <g stroke="#090403" strokeOpacity="0.32" strokeWidth="1">
            <line x1="0" y1="54" x2="300" y2="54" />
            <line x1="0" y1="108" x2="300" y2="108" />
            <line x1="0" y1="162" x2="300" y2="162" />
            <line x1="0" y1="216" x2="300" y2="216" />
            <line x1="0" y1="270" x2="300" y2="270" />
          </g>

          {/* Warm hearth firelight glow from lower left */}
          <rect width="300" height="340" fill="url(#sa-fire-bloom)" />

          {/* Out-of-focus warm golden Christmas tree bokeh lights */}
          <circle cx="42" cy="72" r="24" fill="url(#sa-bokeh)" opacity="0.52" />
          <circle cx="256" cy="64" r="28" fill="url(#sa-bokeh)" opacity="0.46" />
          <circle cx="268" cy="142" r="16" fill="url(#sa-bokeh)" opacity="0.4" />
          <circle cx="34" cy="166" r="18" fill="url(#sa-bokeh)" opacity="0.38" />
          <circle cx="72" cy="118" r="10" fill="url(#sa-bokeh)" opacity="0.45" />
          <circle cx="232" cy="112" r="11" fill="url(#sa-bokeh)" opacity="0.42" />

          {/* Subtle dark evergreen garland framing upper corners */}
          <g opacity="0.88">
            <path
              d="M -6 10 Q 34 36 74 18 Q 48 4 18 -6 Z"
              fill="url(#sa-spruce)"
            />
            <path
              d="M -8 34 Q 26 52 54 38 Q 30 22 2 14 Z"
              fill="#0b281c"
            />
            <path
              d="M 306 10 Q 266 38 224 18 Q 252 4 284 -6 Z"
              fill="url(#sa-spruce)"
            />
            <path
              d="M 308 36 Q 274 52 248 36 Q 272 22 300 14 Z"
              fill="#0b281c"
            />
            {/* Tiny crimson winter holly berries */}
            <circle cx="34" cy="24" r="3" fill="#9c1c26" />
            <circle cx="41" cy="27" r="2.6" fill="#7c131c" />
            <circle cx="264" cy="24" r="3" fill="#9c1c26" />
            <circle cx="257" cy="27" r="2.6" fill="#7c131c" />
          </g>

          {/* ================= SANTA CLAUS PORTRAIT ================= */}

          {/* Back drape of velvet Santa hat + plush hanging pom-pom */}
          <path
            d="M 188 74 C 228 84 242 126 236 160 C 232 174 220 176 210 166 C 214 142 204 114 182 104 Z"
            fill="url(#sa-velvet-hat)"
          />
          <circle cx="225" cy="168" r="16" fill="url(#sa-fur-trim)" />
          <circle cx="220" cy="164" r="9" fill="#fff7ea" opacity="0.5" />

          {/* Broad cozy velvet crimson shoulders & coat */}
          <path
            d="M 32 346 C 36 266 64 218 112 206 L 188 206 C 236 218 264 266 268 346 Z"
            fill="url(#sa-velvet-coat)"
          />

          {/* Warm firelight rim highlight along Santa's left shoulder */}
          <path
            d="M 40 338 C 44 266 72 224 112 211"
            stroke="#f5ae62"
            strokeOpacity="0.48"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Coat subtle velvet fold shadows */}
          <path
            d="M 86 244 C 82 280 86 314 92 344"
            stroke="#2a0408"
            strokeOpacity="0.45"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M 214 244 C 218 280 214 314 208 344"
            stroke="#2a0408"
            strokeOpacity="0.52"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Dark leather belt & brushed antique brass buckle near base */}
          <rect x="64" y="308" width="172" height="22" rx="4" fill="#1b110d" />
          <rect
            x="130"
            y="304"
            width="40"
            height="30"
            rx="5"
            fill="none"
            stroke="url(#sa-brass)"
            strokeWidth="5"
          />
          <line x1="146" y1="319" x2="162" y2="319" stroke="url(#sa-brass)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Center shearling fur coat placket */}
          <path
            d="M 136 226 L 164 226 L 166 306 L 134 306 Z"
            fill="url(#sa-fur-trim)"
            opacity="0.92"
          />

          {/* Plush shearling fur collar framing the beard */}
          <path
            d="M 86 206 C 102 226 124 234 150 234 C 176 234 198 226 214 206 C 204 196 184 194 150 194 C 116 194 96 196 86 206 Z"
            fill="url(#sa-fur-trim)"
          />

          {/* Ears catching subtle warm rim */}
          <ellipse cx="96" cy="144" rx="9" ry="13" fill="#d99470" />
          <ellipse cx="204" cy="144" rx="9" ry="13" fill="#be7a58" />

          {/* Santa's face */}
          <path
            d="M 100 120 C 100 94 200 94 200 120 C 202 154 190 184 150 188 C 110 184 98 154 100 120 Z"
            fill="url(#sa-skin)"
          />

          {/* Warm rosy cheeks */}
          <ellipse cx="122" cy="150" rx="16" ry="11" fill="url(#sa-cheek)" />
          <ellipse cx="178" cy="150" rx="16" ry="11" fill="url(#sa-cheek)" />

          {/* Sculpted silver-white beard — deep under-layer */}
          <path
            d="M 96 146 C 90 184 104 236 150 250 C 196 236 210 184 204 146 C 194 166 176 174 150 174 C 124 174 106 166 96 146 Z"
            fill="url(#sa-beard-shadow)"
          />
          {/* Main flowing beard waves */}
          <path
            d="M 99 150 C 98 186 112 232 150 245 C 188 232 202 186 201 150 C 190 170 172 178 150 178 C 128 178 110 170 99 150 Z"
            fill="url(#sa-beard-main)"
          />
          {/* Subtle painterly beard lock strokes */}
          <path
            d="M 118 184 C 116 204 126 224 142 236"
            stroke="#c6b7a4"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 182 184 C 184 204 174 224 158 236"
            stroke="#b8a792"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 150 192 C 149 212 150 226 150 240"
            stroke="#d4c6b4"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Warm jovial smile peeking beneath the mustache */}
          <path
            d="M 139 175 Q 150 184 161 175"
            stroke="#7d342d"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="#571e1a"
          />

          {/* Sweeping sculpted silver-white mustache */}
          <path
            d="M 150 160 C 138 155 114 159 102 173 C 116 180 138 176 150 169 C 162 176 184 180 198 173 C 186 159 162 155 150 160 Z"
            fill="#fff8ed"
          />
          <path
            d="M 150 169 C 138 174 118 176 105 173 C 120 170 138 166 150 164 C 162 166 180 170 195 173 C 182 176 162 174 150 169 Z"
            fill="#d9cbb9"
            opacity="0.7"
          />

          {/* Warm softly shaded nose */}
          <ellipse cx="150" cy="153" rx="10.5" ry="8" fill="#d98968" />
          <ellipse cx="147.5" cy="150.5" rx="4.2" ry="2.6" fill="#fae0c8" opacity="0.65" />

          {/* Expressive twinkling eyes */}
          <g>
            {/* Left eye */}
            <path
              d="M 123 135 Q 130 128 137 135"
              stroke="#2a1710"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="130" cy="135" r="2.7" fill="#23130d" />
            <circle cx="129" cy="133.8" r="1.0" fill="#fff6e0" />
            {/* Right eye */}
            <path
              d="M 163 135 Q 170 128 177 135"
              stroke="#2a1710"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="170" cy="135" r="2.7" fill="#23130d" />
            <circle cx="169" cy="133.8" r="1.0" fill="#fff6e0" />
          </g>

          {/* Plush silver-white eyebrows */}
          <path
            d="M 116 123 Q 129 116 141 122"
            stroke="#f7efe3"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M 159 122 Q 171 116 184 123"
            stroke="#eee3d3"
            strokeWidth="5.2"
            strokeLinecap="round"
          />

          {/* Round brushed-brass spectacles with soft glass specular glint */}
          <g>
            <circle
              cx="130"
              cy="137"
              r="14.5"
              fill="#fff3d6"
              fillOpacity="0.11"
              stroke="url(#sa-brass)"
              strokeWidth="2.4"
            />
            <circle
              cx="170"
              cy="137"
              r="14.5"
              fill="#fff3d6"
              fillOpacity="0.11"
              stroke="url(#sa-brass)"
              strokeWidth="2.4"
            />
            {/* Bridge & temples */}
            <path
              d="M 144.5 136 Q 150 132 155.5 136"
              stroke="url(#sa-brass)"
              strokeWidth="2.3"
              fill="none"
            />
            <line x1="101" y1="135" x2="115.5" y2="136.5" stroke="url(#sa-brass)" strokeWidth="2" />
            <line x1="184.5" y1="136.5" x2="199" y2="135" stroke="url(#sa-brass)" strokeWidth="2" />
            {/* Glass lens glints */}
            <path d="M 122 130 Q 126 127 131 128" stroke="#fff8e3" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 162 130 Q 166 127 171 128" stroke="#fff8e3" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
          </g>

          {/* Velvet crimson Santa cap crown */}
          <path
            d="M 96 108 C 98 56 142 36 188 52 C 216 62 226 84 220 108 C 194 96 126 94 96 108 Z"
            fill="url(#sa-velvet-hat)"
          />
          {/* Warm firelight highlight on cap left crown */}
          <path
            d="M 106 96 C 110 66 138 49 166 50"
            stroke="#eb8365"
            strokeOpacity="0.42"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Sculpted plush shearling hat brim cuff */}
          <path
            d="M 88 107 C 90 92 118 87 150 87 C 182 87 210 92 212 107 C 213 119 196 122 184 119 C 172 116 162 115 150 115 C 138 115 128 116 116 119 C 104 122 87 119 88 107 Z"
            fill="url(#sa-fur-trim)"
          />
          <path
            d="M 96 102 C 118 93 156 91 198 100"
            stroke="#fffaf0"
            strokeOpacity="0.65"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* ================= GLOWING GOLDEN STAR IN SANTA'S HANDS ================= */}

          {/* Soft golden starlight aura illuminating beard & coat */}
          <circle cx="150" cy="262" r="76" fill="url(#sa-star-aura)" />

          {/* Warm forest-velvet & fur-cuffed mittens cradling the star */}
          <g>
            {/* Left mitten */}
            <path
              d="M 94 276 C 98 256 120 254 134 264 C 138 274 132 288 116 292 C 102 294 92 286 94 276 Z"
              fill="#5d1018"
              stroke="#3a080d"
              strokeWidth="1.5"
            />
            <ellipse cx="98" cy="284" rx="12" ry="15" transform="rotate(-18 98 284)" fill="url(#sa-fur-trim)" />

            {/* Right mitten */}
            <path
              d="M 206 276 C 202 256 180 254 166 264 C 162 274 168 288 184 292 C 198 294 208 286 206 276 Z"
              fill="#4d0c13"
              stroke="#2e060a"
              strokeWidth="1.5"
            />
            <ellipse cx="202" cy="284" rx="12" ry="15" transform="rotate(18 202 284)" fill="url(#sa-fur-trim)" />
          </g>

          {/* Sculpted luminous 8-point antique gold Christmas star */}
          <g filter="url(#sa-soft-glow)">
            <path
              d="M 150 226 L 156.5 251.5 L 178 242 L 163 260 L 186 266 L 161.5 271.5 L 172 292 L 154 276 L 150 298 L 146 276 L 128 292 L 138.5 271.5 L 114 266 L 137 260 L 122 242 L 143.5 251.5 Z"
              fill="url(#sa-star-gold)"
            />
            <circle cx="150" cy="264" r="7" fill="#fff8de" />
          </g>

          {/* Subtle golden specular sparkles around the cradled star */}
          <g fill="#ffefc2" opacity="0.85">
            <circle cx="112" cy="238" r="1.8" />
            <circle cx="188" cy="236" r="1.6" />
            <circle cx="122" cy="296" r="1.4" />
            <circle cx="179" cy="294" r="1.5" />
          </g>

          {/* Delicate warm inner frame vignette for museum-portrait depth */}
          <rect
            x="1"
            y="1"
            width="298"
            height="338"
            rx="13"
            fill="none"
            stroke="#d6b16a"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
        </g>
      </svg>

      {/* Subtle floating CSS golden hearth embers */}
      <div className="santa-embers" aria-hidden="true">
        {EMBERS.map((e, idx) => (
          <span
            key={idx}
            className="santa-ember"
            style={{
              left: e.left,
              width: `${e.size}px`,
              height: `${e.size}px`,
              animationDelay: e.delay,
              animationDuration: e.duration,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default SantaArt;
