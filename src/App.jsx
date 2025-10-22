import React, { useEffect, useState } from 'react'
import './App.css'

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000 // 5.5 hours
const DAY_MS = 24 * 60 * 60 * 1000

function getISTMidnightTimestamp(date = new Date()) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000
  const istMs = utcMs + IST_OFFSET_MS
  const istDate = new Date(istMs)
  const y = istDate.getFullYear()
  const m = istDate.getMonth()
  const d = istDate.getDate()
  const utcForIstMidnight = Date.UTC(y, m, d)
  return utcForIstMidnight - IST_OFFSET_MS
}

export default function App() {
  // Anchor: 22 Oct 2025 (IST) -> 3 mg. Alternates every day.
  const ANCHOR_YEAR = 2025
  const ANCHOR_MONTH_ZERO = 9 // October (zero-based)
  const ANCHOR_DAY = 22
  const ANCHOR_DOSE = 3

  const [istNowTs, setIstNowTs] = useState(() => {
    const d = new Date()
    const utcMs = d.getTime() + d.getTimezoneOffset() * 60000
    return utcMs + IST_OFFSET_MS
  })

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date()
      const utcMs = d.getTime() + d.getTimezoneOffset() * 60000
      setIstNowTs(utcMs + IST_OFFSET_MS)
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const istNow = new Date(istNowTs)

  const anchorDate = new Date(Date.UTC(ANCHOR_YEAR, ANCHOR_MONTH_ZERO, ANCHOR_DAY))
  const anchorMidTs = getISTMidnightTimestamp(anchorDate)

  function doseForTimestamp(ts) {
    const daysDiff = Math.round((ts - anchorMidTs) / DAY_MS)
    const sameAsAnchor = Math.abs(daysDiff) % 2 === 0
    return sameAsAnchor ? ANCHOR_DOSE : (ANCHOR_DOSE === 2 ? 3 : 2)
  }

  const todayMidTs = getISTMidnightTimestamp(new Date())
  const todayDose = doseForTimestamp(todayMidTs)
  const tomorrowDose = doseForTimestamp(todayMidTs + DAY_MS)

  // Time components
  let hr = istNow.getHours()
  const min = istNow.getMinutes()
  const sec = istNow.getSeconds()
  const midday = hr >= 12 ? 'PM' : 'AM'
  if (hr === 0) hr = 12
  else if (hr > 12) hr -= 12

  const pad = (n) => (n < 10 ? '0' + n : String(n))

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayName = days[istNow.getDay()]
  const dateString = `${pad(istNow.getDate())}-${pad(istNow.getMonth() + 1)}-${istNow.getFullYear()}`

  // Dose and day change logic
  const [dose, setDose] = useState(todayDose);
  const [day, setDay] = useState(dayName);
  const [isOriginal, setIsOriginal] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      if (isOriginal) {
        setDose(tomorrowDose);
        setDay(days[(istNow.getDay() + 1) % 7]);
      } else {
        setDose(todayDose);
        setDay(dayName);
      }
      setIsOriginal(!isOriginal);
    }, 5000); // 5 seconds delay

    return () => clearInterval(interval);
  }, [isOriginal, todayDose, tomorrowDose, dayName, days, istNow.getDay()]);

  return (
    <div className="box">
      <div className="container">
        <div className="shape1"></div>
        <div className="shape2"></div>
        <div className="clock">
          <div id="day"><Decoder text={day} className="decoder-day" /></div>
          <div className="wrapper">
            <div id="time">{pad(hr)}:{pad(min)}:{pad(sec)}</div>
            <div id="midday">{midday}</div>
            <div id="date">{dateString}</div>

            <div className="dose-row">
              <div className="dose-item">
                <div className="dose-label fs-4 fw-bold">Today</div>
                <div className={`dose active dose-${todayDose}`}><Decoder text={`${dose} mg`} className="decoder-dose" /></div>
              </div>
              <div className="dose-item">
                <div className="dose-label fs-4 fw-bold">Tomorrow</div>
                <div className={`dose active dose-${tomorrowDose}`}><Decoder text={`${tomorrowDose} mg`} className="decoder-dose" /></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// --- Decoder component: creates spans and runs a GSAP-like decoder animation using the CDN script ---
function loadGsap() {
  return new Promise((resolve, reject) => {
    if (window.gsap) return resolve(window.gsap)
    const s = document.createElement('script')
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.4/gsap.min.js'
    s.onload = () => resolve(window.gsap)
    s.onerror = reject
    document.head.appendChild(s)
  })
}

function Decoder({ text = '', className = '' }) {
  const ref = React.useRef(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return

    // helper to render original text into spans
    const renderSpans = () => {
      container.innerHTML = ''
      for (const ch of text) {
        const span = document.createElement('span')
        span.innerHTML = ch === ' ' ? '&nbsp;' : ch
        container.appendChild(span)
      }
    }

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890!@#$%^&*()_-+=[]{}|;:,.<>?'

    let tl = null
    let restartTimeout = null
    let killed = false

    // Run one decode cycle: scramble -> reveal -> wait 5s -> repeat
    const runOnce = () => {
      if (killed) return
      // ensure spans exist
      if (!container.children.length) renderSpans()
      loadGsap().then(g => {
        if (killed) return
        const gsap = g
        const letters = Array.from(container.children)
        // kill previous timeline if any
        try { if (tl) tl.kill() } catch (e) {}

        // create a timeline that does a single pass (no repeat)
        tl = gsap.timeline({ repeat: 0 })

        letters.forEach((letter, i) => {
          const original = letter.innerHTML
          if (original === '&nbsp;') return
          const proxy = { idx: 0 }
          tl.to(proxy, {
            idx: chars.length - 1,
            duration: 1.2,
            ease: 'power2.inOut',
            onUpdate: () => {
              const r = Math.floor(Math.random() * chars.length)
              letter.textContent = chars[r]
            },
            onComplete: () => {
              letter.textContent = original
            }
          }, i * 0.08)
        })

        // when timeline completes, reveal text (already set in onComplete), then wait 5s and restart
        tl.eventCallback('onComplete', () => {
          if (killed) return
          // ensure original text is present
          letters.forEach(l => {
            if (l.innerHTML === '&nbsp;') return
            // no-op: onComplete handlers already set textContent to original
          })
          // schedule restart after 5s
          restartTimeout = setTimeout(() => {
            if (killed) return
            renderSpans()
            runOnce()
          }, 5000)
        })
      }).catch(() => {
        // if GSAP fails to load, just render the spans and don't try again
        renderSpans()
      })
    }

    // start immediately
    renderSpans()
    runOnce()

    return () => {
      killed = true
      try { if (tl) tl.kill() } catch (e) {}
      if (restartTimeout) clearTimeout(restartTimeout)
    }
  }, [text])

  return <span className={className} ref={ref} aria-hidden>{/* spans injected here */}</span>
}