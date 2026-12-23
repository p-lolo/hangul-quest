import type { Id } from '../world/people'
import type { Face } from '../world/game'

// Portraits are tiled at integer coordinates so the silhouettes stay crisp at game scale.
function Portrait({ id, face }: { id: Id; face: Face }) {
  const m = id === 'minji',
    j = id === 'jihun',
    s = id === 'seongho'
  const hair = m ? '#703444' : j ? '#362e59' : '#392842',
    shine = m ? '#bd535a' : j ? '#69558a' : '#654052'
  const cloth = m ? '#6acdb6' : j ? '#67559e' : '#e26448',
    dark = m ? '#217777' : j ? '#352e64' : '#95334c'
  const smile = face === 'spark' || face === 'happy',
    think = face === 'think'
  return (
    <svg className="portrait" viewBox="0 0 80 86" aria-hidden="true" shapeRendering="crispEdges">
      <g stroke="#221934" strokeWidth="2" strokeLinejoin="round">
        {m && <path fill={hair} d="M20 18V9h4V6h10V3h13v3h9v4h5v7h-5v6z" />}
        <path
          fill={hair}
          d={
            m
              ? 'M8 55V32h3V20h6v-6h8V9h26v3h9v6h5v8h4v22h4v10h-4v5H13v-8z'
              : 'M11 40V22H8v-5h7v-6h8V5h19V2h9v4h8v6h7v7h4v14h-4v9z'
          }
        />
        <path fill={cloth} d="M5 86V73h4v-6h7v-4h12v-6h24v6h12v4h7v6h4v13" />
        <path fill="#efa17e" d="M32 55v10h4v4h8v-4h4V55z" />
        <path fill={dark} d="M13 86V75h5v6h44v-6h5v11" />
        {j ? (
          <>
            <path fill="#22233f" d="M25 63l15 9 14-9-3 23H28z" />
            <path fill="#feb963" d="M59 61h6v9H54v7h-9v7H34v-6h8v-7h9v-5h8z" />
          </>
        ) : (
          <path fill={m ? '#274966' : '#43304c'} d="M22 64h5v9h26v-9h5v22H22z" />
        )}
        <path fill="#faaa86" d="M18 35h-6v11h6v4h5v5h6v4h21v-3h7v-5h5v-5h6V35h-6V20H18z" />
        <path fill="#ffcf9e" stroke="none" d="M21 26h38v23h-4v4h-6v3H30v-3h-5v-4h-4z" />
        <path
          fill={hair}
          d={
            m
              ? 'M14 42V24h5v-5h9v-5h23v4h8v5h5v17h-4v-7h-7v-5h-7v-5h-4v5h-7v4H24v5h-5v5z'
              : j
                ? 'M15 40V20h6v-6h34v4h7v22h-4v-7h-6v-8h-5v6h-5v4h-6v-7h-4v4h-7v4h-6v4z'
                : 'M15 39V18h50v20h-6v-8h-6v-4H28v4h-7v9z'
          }
        />
        <path fill={shine} stroke="none" d="M18 26v-5h6v-4h12v3h-6v4h-6v2zm28-10h8v4h4v4h-6v-3h-6z" />
        {s && (
          <>
            <path fill="#ef5f43" d="M11 30v-8h4v-8h9V9h29v4h8v8h7v8H51v-5H29v5z" />
            <path fill="#ffd563" stroke="none" d="M36 14h9v7h-9z" />
          </>
        )}
        {m && <path fill="#ffd64d" d="M56 20v-5h4v5h5v4h-5v5h-4v-5h-5v-4z" />}
        <path fill="#f6877f" stroke="none" d="M22 45h8v3h-8zm29 0h7v3h-7z" />
        {s && <path fill="#794043" d="M29 49h7v-3h8v3h7v3H29z" />}
        {[29, 50].map((x) => (
          <g key={x} transform={`translate(${x} 40)`}>
            {smile ? (
              <path d="M-4 2v-3h2v-2h5v2h2v3" fill="none" />
            ) : (
              <>
                <rect x="-2" y="-3" width="5" height="7" fill="#392446" />
                <rect x="-1" y="-3" width="2" height="3" stroke="none" fill="white" />
              </>
            )}
            {think && <path d="M-4 -5l7 -2" />}
          </g>
        ))}
        <path fill="#de555e" d={smile ? 'M36 50h8v4h-8z' : think ? 'M38 52h5' : 'M38 50h5v2h-5z'} />
        {m && (
          <>
            <path fill="none" stroke="#642a42" strokeWidth="1.6" d="M19 36h17v10H19zm25 0h17v10H44zm-8 4h8" />
            <path fill="#ffd66d" d="M37 77h6v5h-6z" />
          </>
        )}
        {j && <path fill="#83ead5" d="M16 42h4v6h-4z" />}
      </g>
      {face === 'spark' && (
        <path fill="#fff691" d="M5 20h2v4h4v2H7v4H5v-4H1v-2h4zm67 25h3v5h5v3h-5v5h-3v-5h-5v-3h5z" />
      )}
    </svg>
  )
}
export function Scene({ id, face = 'talk' }: { id: Id; face?: Face }) {
  const m = id === 'minji',
    j = id === 'jihun'
  return (
    <div className={'scene ' + id} aria-hidden="true">
      <svg
        className="room"
        viewBox="0 0 192 112"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
      >
        <rect width="192" height="112" fill={m ? '#833d51' : j ? '#26204b' : '#a44147'} />
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${i * 11}h192m-${i % 2 ? 12 : 24} 0v11m-34 0v-11m-34 0v11m-34 0v-11m-34 0v11`}
            stroke="#311735"
            opacity=".32"
          />
        ))}
        <rect
          x="10"
          y="14"
          width="74"
          height="68"
          stroke="#401f3b"
          strokeWidth="5"
          fill={j ? '#532684' : '#37386a'}
        />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} transform={`translate(${12 + i * 8} ${34 + ((i * 13) % 23)})`}>
            <rect width="8" height="39" fill={i % 2 ? '#1e2253' : '#2e275b'} />
            <path d="M2 4h2m1 5h2m-5 6h2m1 6h2" stroke={i % 2 ? '#67ddd8' : '#ffa470'} strokeWidth="2" />
          </g>
        ))}
        <circle cx="57" cy="27" r="8" fill="#ffe9aa" />
        <path d="M46 14v68M10 33h75M10 80h74" stroke="#532840" strokeWidth="4" />
        <path fill="#40203b" d="M113 9h72v67h-72z" />
        {[28, 48, 68].map((y) => (
          <g key={y}>
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i} transform={`translate(${118 + i * 9} ${y})`}>
                <path
                  fill={['#d98051', '#c73c50', '#5fbca2', '#fcbd66'][(i + y) % 4]}
                  d="M0 0v-9h2v-4h3v4h2v9z"
                />
                <rect x="1" y="-6" width="5" height="3" fill="#ffe0a3" />
              </g>
            ))}
            <path d={`M110 ${y}h78`} stroke="#aa5352" strokeWidth="4" />
          </g>
        ))}
        {j && (
          <g>
            <path d="M0 0l45 90h43L22 0zm192 0l-45 90h-43L170 0z" fill="#af58fa" opacity=".45" />
            {[12, 138].map((x) => (
              <g key={x} transform={`translate(${x} 32)`}>
                <rect width="42" height="58" stroke="#9160be" strokeWidth="2" fill="#191633" />
                {[13, 40].map((y) => (
                  <circle key={y} cx="21" cy={y} r="10" fill="#30244d" stroke="#67518d" strokeWidth="3" />
                ))}
              </g>
            ))}
            <path
              fill="none"
              d="M27 29V14l14-3v15M149 21l6-8 5 9 6-10 6 9"
              stroke="#ff80c1"
              strokeWidth="3"
            />
          </g>
        )}
        {[26, 151].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M8 0v13" stroke="#301e37" strokeWidth="2" />
            <circle cx="8" cy="20" r="24" fill="#ffb644" opacity=".12" />
            <path fill={j ? '#50f9ec' : m ? '#ffb54e' : '#ff633f'} d="M4 11h8v4h4v4h3v6H-3v-6h3v-4h4z" />
            <path fill="#fff0a2" d="M-2 23h20v3H-2zm7 3h6v3H5z" />
          </g>
        ))}
        <path d="M0 82h192v30H0z" fill="#56243d" />
        <path d="M0 83h192M0 99h192" stroke={j ? '#8674e5' : '#f8935c'} strokeWidth="3" />
      </svg>
      <Portrait id={id} face={face} />
      <svg className="counter" viewBox="0 0 192 23" shapeRendering="crispEdges">
        <path fill="#44213a" d="M0 9h192v14H0z" />
        <path fill={j ? '#766dae' : '#df784c'} d="M0 10h192v6H0z" />
        <path stroke={j ? '#77eee8' : '#ffcd78'} strokeWidth="2" d="M0 10h192" />
        {m ? (
          <>
            <path fill="#fff3c9" d="M25 0h19v2h6v7h-6v3H27V9h-2zm-4 13h28v2H21z" />
            <path fill="#87433a" d="M27 1h15v2H27zm17 3h4v3h-4z" />
          </>
        ) : j ? (
          <path stroke="#211735" strokeWidth="3" d="M36 11h11L36 -7" />
        ) : (
          <path fill="#ffcc53" d="M23 11V2h4v-4h7v4h3v9zm11 0V5h4V0h6v4h5v7z" />
        )}
        <path fill="#198374" d="M145 6v-9h6v4h3v-6h5v6h4v-4h5v9z" />
        <rect x="149" y="5" width="15" height="9" fill="#ff945d" />
      </svg>
    </div>
  )
}
