"use client";

import { useId, useState } from 'react'

export type ChanguitoState = 'idle' | 'private' | 'happy'
const gold = '#F6AB32', orange = '#EA6226', ink = '#151313', ivory = '#FAF3EB', mostaza = '#E7B466'
const eye = 'M0 0 C0 -67 55 -123 123 -123 C190 -123 239 -67 239 -2 Z'

export function Changuito({ state = 'idle', className }: { state?: ChanguitoState; className?: string }) {
  const id = useId()
  const [current, setCurrent] = useState(state)
  const [previous, setPrevious] = useState<ChanguitoState>(state)
  if (state !== current) {
    setPrevious(current)
    setCurrent(state)
  }
  const happy = state === 'happy'
  const closing = state === 'private' && previous === 'idle'   
  const opening = state === 'idle' && previous !== 'idle'      
  const openEyes = state === 'idle' || closing || (happy && previous !== 'private')
  const closedEyes = state === 'private' || (state === 'idle' && previous === 'private') || (happy && previous === 'private')

  const openEyesClass = happy ? 'cart-eyes-close'
    : closing ? 'cart-eyes-shut'
    : opening ? 'cart-blink cart-eyes-open'
    : 'cart-blink'
  const closedEyesClass = happy ? 'cart-eyes-fade'
    : state === 'idle' ? 'cart-eyes-fade-fast'
    : closing ? 'cart-closed-in cart-closed-in-late'
    : previous === 'happy' ? 'cart-closed-in'
    : undefined
  return <svg className={`overflow-visible ${className ?? ''}`} viewBox="0 0 1240 1140" role="img" aria-label={{idle:'Changuito mirando alrededor',private:'Changuito cierra los ojos',happy:'Changuito con ojos de alegría'}[state]}>
    <defs>
      <clipPath id={id}><path d={eye}/></clipPath>
    </defs>
    <g transform="translate(-155 -250)">
    <g className={state === 'happy' ? 'cart-happy' : 'cart-idle'}>
      <g>
        <path fill={orange} d="M744 561 L790 414 Q804 367 851 373 L1150 417 Q1207 426 1195 484 L1177 561 Z"/>
        <path fill={gold} d="M480 561 L421 428 Q414 412 395 412 H259 A52.5 52.5 0 0 1 259 307 H451 Q487 307 502 340 L600 561 H1293 C1328 561 1351 594 1338 625 L1171 998 Q1145 1052 1081 1052 H585 Q533 1052 508 1003 L343 629 C327 594 352 561 387 561 Z"/>
      </g>
      {closedEyes && <g className={closedEyesClass} fill="none" stroke={ink} strokeWidth="24" strokeLinecap="round">
        {[694,999].map(x => <path key={x} d={`M${x - 78} 790 Q${x} 826 ${x + 78} 790`}/>)}
      </g>}
      {openEyes && <g>
        {[575,879].map(x => <g key={x} transform={`translate(${x} 815)`}><g className={openEyesClass} clipPath={`url(#${id})`}>
          <path d={eye} fill={ivory}/><circle className={state === 'idle' ? 'cart-look' : undefined} cx="210" cy="0" r="120" fill={ink}/>
        </g></g>)}
      </g>}
      {happy && <g className={previous === 'private' ? 'cart-happy-eyes' : 'cart-happy-eyes cart-happy-eyes-late'} fill="none" stroke={ink} strokeWidth="24" strokeLinecap="round">
        {[694,999].map(x => <path key={x} d={`M${x - 78} 790 Q${x} 680 ${x + 78} 790`}/>)}
      </g>}
      {[596,1073].map((x,i) => {
        const pivot = (x + (i ? 999 : 694)) / 2
        return <g key={x} transform={`translate(${pivot} 994)`}>
          <g className="cart-leg">
            <g transform={`translate(${-pivot} -994)`}>
              <path fill={gold} d={i ? 'M996 994 H1076 L1045 1043 L1097 1176 H1023 L968 1043 Z' : 'M605 994 H685 L705 1043 L647 1176 H570 L625 1043 Z'}/>
              <g className="cart-wheel">
                <circle cx={x} cy="1231" r="100.5" fill={ink}/>
                <circle cx={x} cy="1231" r="37" fill={mostaza}/>
              </g>
            </g>
          </g>
        </g>
      })}
    </g>
    </g>
  </svg>
}
