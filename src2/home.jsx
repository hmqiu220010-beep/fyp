import { useRef, useState } from 'react'
import './home.css'
import Report from './report.jsx'
import History from './history.jsx'
import Profile from './profile.jsx'

const tips = [
  {
    title: 'Sunscreen is your best friend!',
    text: 'Protect your skin from UV rays every day, even when it is cloudy.',
    icon: '☀'
  },
  {
    title: 'Keep your skin hydrated!',
    text: 'A gentle moisturizer helps support your skin barrier.',
    icon: '✿'
  },
  {
    title: 'Be gentle with your skin!',
    text: 'Avoid harsh scrubbing. A gentle cleansing routine is enough.',
    icon: '🌿'
  }
]

const tipArticles = [
  {
    title: 'The importance of cleansing',
    tag: 'DAILY CARE',
    text: 'Cleansing helps remove dirt, sweat, sunscreen and excess oil that collect on your skin throughout the day. Choose a gentle cleanser and avoid scrubbing.',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800'
  },
  {
    title: 'Give your skin hydration',
    tag: 'HYDRATION',
    text: 'Moisturizer helps reduce water loss and supports the skin barrier. Apply it after cleansing while your skin is slightly damp.',
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800'
  },
  {
    title: 'Make sun protection a habit',
    tag: 'SUN PROTECTION',
    text: 'Broad-spectrum SPF 30 or higher helps protect against UV exposure. Reapply as directed, especially when spending time outdoors.',
    image: 'https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?w=800'
  },
  {
    title: 'Keep your routine simple',
    tag: 'SKINCARE BASICS',
    text: 'A long list of products is not necessary. Gentle cleansing, moisturizing and sun protection are useful foundations for everyday care.',
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800'
  }
]

const skinParameters = [
  {
    name: 'Acne',
    number: '01',
    symbol: '✿',
    color: 'acne',
    subtitle: 'Blemishes and breakouts',
    description: 'Acne is a skin condition that can involve pimples, blackheads and whiteheads. It commonly appears when pores become blocked.',
    care: 'Use a gentle cleanser, avoid picking at blemishes and choose products labelled non-comedogenic.'
  },
  {
    name: 'Pigmentation',
    number: '02',
    symbol: '☀',
    color: 'pigmentation',
    subtitle: 'Uneven skin tone',
    description: 'Pigmentation describes areas where the skin appears darker or has a different tone from the surrounding skin.',
    care: 'Daily sun protection is an important part of caring for uneven skin tone.'
  },
  {
    name: 'Texture',
    number: '03',
    symbol: '❋',
    color: 'texture',
    subtitle: 'Skin surface and pores',
    description: 'Skin texture describes how smooth or uneven the skin surface appears. Visible pores are a natural feature of skin.',
    care: 'Gentle cleansing and moisturizing can support the skin barrier. Avoid aggressive scrubbing.'
  },
  {
    name: 'Wrinkles',
    number: '04',
    symbol: '♡',
    color: 'wrinkles',
    subtitle: 'Fine lines and folds',
    description: 'Fine lines and wrinkles are natural features of skin. Their appearance can be influenced by age, facial movement and sun exposure.',
    care: 'Sun protection and regular moisturizing help support everyday skin care.'
  },
  {
    name: 'Radiance',
    number: '05',
    symbol: '✦',
    color: 'radiance',
    subtitle: 'Brightness and glow',
    description: 'Radiance describes the overall appearance of skin brightness and whether the skin looks fresh or dull.',
    care: 'A consistent gentle routine, adequate hydration and sun protection can support healthy-looking skin.'
  }
]

function Icon({ name, size = 24 }) {
  const paths = {
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    camera: <><path d="M4 8h4l2-3h4l2 3h4v11H4z" /><circle cx="12" cy="13" r="3" /></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    tips: <path d="M9 18h6M10 22h4M8 14a7 7 0 1 1 8 0c-1 1-1 2-1 4h-6c0-2-1-3-1-4z" />,
    routine: <><path d="M8 4h11v17H5V7z" /><path d="M8 4v4H5M9 13h7M9 17h7" /></>,
    insights: <path d="M4 19h16M6 16V9M12 16V4M18 16v-5" />,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    analysis: <><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5M8 11h6M11 8v6" /></>
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function BlogHeader({ onBack }) {
  return (
    <header className="blog-header">
      <button className="blog-back" onClick={onBack}>←</button>
      <span>DERMÉA</span>
      <span className="blog-header-flower">✿</span>
    </header>
  )
}

/* PAGE 1: SKINCARE TIPS */
function TipsPage({ onBack }) {
  return (
    <main className="blog-page tips-page">
      <BlogHeader onBack={onBack} />

      <section className="blog-hero">
        <span className="blog-eyebrow">THE SKINCARE JOURNAL</span>
        <h1>Small habits,<br />happy skin.</h1>
        <p>
          A collection of simple skincare reminders and everyday habits
          to help you care for your skin.
        </p>
        <div className="blog-hero-decoration">✿</div>
      </section>

      <section className="blog-articles">
        <div className="blog-section-heading">
          <div>
            <span>THE LITTLE THINGS MATTER</span>
            <h2>From the journal</h2>
          </div>
          <span className="blog-flower">✿</span>
        </div>

        <div className="blog-grid">
          {tipArticles.map((article, index) => (
            <article className="blog-card" key={article.title}>
              <div className="blog-image-wrap">
                <img src={article.image} alt={article.title} loading="lazy" />
                <span className="blog-number">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="blog-card-content">
                <span className="blog-tag">{article.tag}</span>
                <h3>{article.title}</h3>
                <p>{article.text}</p>
                <span className="blog-read-label">
                  DERMÉA SKIN GUIDE <span>✦</span>
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="blog-footer">
        <span>✿</span>
        <h3>A little care goes a long way.</h3>
        <p>Understand your skin. Care for it gently. Keep learning.</p>
      </section>
    </main>
  )
}

/* PAGE 2: RECOMMENDED ROUTINE */
function RoutinePage({ onBack, onOpenReport }) {
  return (
    <main className="routine-page">
      <BlogHeader onBack={onBack} />

      <section className="routine-hero">
        <span className="routine-eyebrow">THE DERMÉA ROUTINE GUIDE</span>
        <h1>Your day,<br />your skin ritual.</h1>
        <p>
          A simple guide to morning and evening skincare,
          with helpful reminders for different skin concern levels.
        </p>
        <div className="routine-hero-decoration">☼</div>
      </section>

      <section className="routine-schedule">
        <div className="routine-title-row">
          <div>
            <span>EVERYDAY ESSENTIALS</span>
            <h2>Build your routine</h2>
          </div>
          <span className="routine-title-icon">◷</span>
        </div>

        <div className="routine-period morning-period">
          <div className="period-heading">
            <span className="period-symbol">☀</span>
            <div>
              <h3>Good morning</h3>
              <p>Your morning skincare steps</p>
            </div>
            <span className="period-label">AM</span>
          </div>

          <div className="routine-steps">
            <div className="routine-step">
              <span className="step-number">01</span>
              <div>
                <strong>Gentle cleanser</strong>
                <p>Wash away overnight oil and buildup without scrubbing.</p>
              </div>
            </div>
            <div className="routine-step">
              <span className="step-number">02</span>
              <div>
                <strong>Moisturizer</strong>
                <p>Apply a suitable moisturizer to support your skin barrier.</p>
              </div>
            </div>
            <div className="routine-step">
              <span className="step-number">03</span>
              <div>
                <strong>Sun protection</strong>
                <p>Finish with broad-spectrum SPF 30 or higher.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="routine-period evening-period">
          <div className="period-heading">
            <span className="period-symbol">☾</span>
            <div>
              <h3>Wind down</h3>
              <p>Your evening skincare steps</p>
            </div>
            <span className="period-label">PM</span>
          </div>

          <div className="routine-steps">
            <div className="routine-step">
              <span className="step-number">01</span>
              <div>
                <strong>Cleanse gently</strong>
                <p>Remove sunscreen, makeup and the day's buildup.</p>
              </div>
            </div>
            <div className="routine-step">
              <span className="step-number">02</span>
              <div>
                <strong>Moisturize</strong>
                <p>Finish with moisturizer to help maintain hydration.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="severity-guide">
        <span className="routine-eyebrow">A LITTLE EXTRA GUIDANCE</span>
        <h2>Understanding concern levels</h2>
        <p className="severity-intro">
          General skincare reminders for different levels of visible skin concerns.
        </p>

        <div className="severity-guide-row mild-guide">
          <span className="severity-dot" />
          <div>
            <strong>Mild concerns</strong>
            <p>Keep a simple routine, stay consistent and avoid adding too many products at once.</p>
          </div>
        </div>

        <div className="severity-guide-row moderate-guide">
          <span className="severity-dot" />
          <div>
            <strong>Moderate concerns</strong>
            <p>Continue gentle daily care. Consider professional advice when concerns persist.</p>
          </div>
        </div>

        <div className="severity-guide-row severe-guide">
          <span className="severity-dot" />
          <div>
            <strong>More noticeable concerns</strong>
            <p>A dermatologist can help assess significant or persistent skin concerns and discuss suitable care.</p>
          </div>
        </div>
      </section>

      <button className="routine-report-link" onClick={onOpenReport}>
        <span>
          <small>YOUR OWN SKIN REPORT</small>
          <strong>View your personalized recommendations</strong>
        </span>
        <span className="routine-report-arrow">→</span>
      </button>

      <p className="routine-disclaimer">
        This is a general educational guide. It does not replace advice from a
        qualified skincare professional.
      </p>
    </main>
  )
}

/* PAGE 3: SKIN INSIGHTS */
function InsightsPage({ onBack }) {
  return (
    <main className="insights-page">
      <BlogHeader onBack={onBack} />

      <section className="insights-hero">
        <span>BEYOND THE SURFACE</span>
        <h1>Get to know<br />your skin.</h1>
        <p>
          Five different aspects come together to describe the appearance
          of your skin.
        </p>
        <div className="insights-orbit">
          <span>✦</span>
          <span>✿</span>
          <span>☼</span>
        </div>
      </section>

      <section className="insights-intro">
        <span>THE FIVE PARAMETERS</span>
        <h2>What does DERMÉA assess?</h2>
        <p>
          Each parameter describes a different visible skin characteristic.
          Explore what each one means below.
        </p>
      </section>

      <section className="parameter-insight-list">
        {skinParameters.map(parameter => (
          <article
            className={`parameter-insight parameter-insight-${parameter.color}`}
            key={parameter.name}
          >
            <div className="insight-number">{parameter.number}</div>
            <div className="insight-symbol">{parameter.symbol}</div>
            <div className="insight-body">
              <span>{parameter.subtitle}</span>
              <h3>{parameter.name}</h3>
              <p>{parameter.description}</p>
              <div className="insight-care">
                <strong>CARE NOTE</strong>
                <p>{parameter.care}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="insights-bottom">
        <span>✧</span>
        <h2>Every skin is different.</h2>
        <p>
          These parameters provide an overview of visible skin characteristics.
          Results are preliminary and are not a medical diagnosis.
        </p>
      </section>
    </main>
  )
}

export default function Home({ username = 'there', onLogout }) {
  const fileInput = useRef(null)

  const [displayName, setDisplayName] = useState(username)
  const [image, setImage] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('Home')
  const [loading, setLoading] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [blogPage, setBlogPage] = useState(null)
  const [tip] = useState(() => tips[Math.floor(Math.random() * tips.length)])

  const chooseImage = event => {
    const file = event.target.files?.[0]

    if (file && file.type.startsWith('image/')) {
      setShowHistory(false)
      setShowProfile(false)
      setBlogPage(null)
      setImage(URL.createObjectURL(file))
      setLoading(true)

      // Temporary frontend demonstration.
      // Replace this timer when the real AI analysis is connected.
      setTimeout(() => {
        setLoading(false)
        setShowReport(true)
        setActiveTab('Analysis')
      }, 2500)
    }

    event.target.value = ''
  }

  const menuItems = [
    ['Scan', 'camera'],
    ['Analysis', 'analysis'],
    ['History', 'history'],
    ['Profile', 'profile']
  ]

  if (blogPage === 'Tips') {
    return <TipsPage onBack={() => setBlogPage(null)} />
  }

  if (blogPage === 'Routine') {
    return (
      <RoutinePage
        onBack={() => setBlogPage(null)}
        onOpenReport={() => {
          setBlogPage(null)
          setShowReport(true)
          setActiveTab('Analysis')
        }}
      />
    )
  }

  if (blogPage === 'Insights') {
    return <InsightsPage onBack={() => setBlogPage(null)} />
  }

  if (showReport) {
    return (
      <Report
        username={displayName}
        onBack={() => {
          setShowReport(false)
          setActiveTab('Home')
        }}
      />
    )
  }

  if (showHistory) {
    return (
      <>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={chooseImage}
        />

        <History
          onHome={() => {
            setShowHistory(false)
            setActiveTab('Home')
          }}
          onScan={() => fileInput.current?.click()}
          onProfile={() => {
            setShowHistory(false)
            setShowProfile(true)
            setActiveTab('Profile')
          }}
        />
      </>
    )
  }

  if (showProfile) {
    return (
      <>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={chooseImage}
        />

        <Profile
          username={displayName}
          onNameChange={setDisplayName}
          onLogout={onLogout}
          onHome={() => {
            setShowProfile(false)
            setActiveTab('Home')
          }}
          onScan={() => fileInput.current?.click()}
          onHistory={() => {
            setShowProfile(false)
            setShowHistory(true)
            setActiveTab('History')
          }}
        />
      </>
    )
  }

  return (
    <main className="home-page">
      <header className="home-header">
        <div className="menu-wrap">
          <button
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name="menu" size={27} />
          </button>

          {menuOpen && (
            <div className="dropdown-menu">
              {menuItems.map(([label, icon]) => (
                <button
                  key={label}
                  onClick={() => {
                    setActiveTab(label)
                    setMenuOpen(false)

                    if (label === 'Scan') {
                      fileInput.current?.click()
                    }

                    if (label === 'Analysis' && image) {
                      setShowReport(true)
                    }

                    if (label === 'History') {
                      setShowHistory(true)
                    }

                    if (label === 'Profile') {
                      setShowProfile(true)
                    }
                  }}
                >
                  <Icon name={icon} size={19} />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <span className="header-brand">DERMÉA</span>
      </header>

      <section className="welcome-section">
        <div className="welcome-text">
          <h2>Hi, {displayName.trim() || 'there'}! <span>👋</span></h2>
          <p>Welcome, take care of your skin today ✨</p>
        </div>

        <div className="profile-avatar">
          <svg viewBox="0 0 100 100" aria-label="Illustrated face avatar">
            <circle cx="50" cy="50" r="49" fill="#E7EBDD" />
            <path d="M23 43 Q20 12 51 13 Q83 12 79 48 L76 71 L25 71Z" fill="#6F594B" />
            <ellipse cx="50" cy="53" rx="25" ry="31" fill="#EFC6A8" />
            <path d="M25 46 Q27 13 52 17 Q76 14 78 45 Q66 31 51 32 Q38 32 25 46Z" fill="#6F594B" />
            <path d="M38 53h5M58 53h5" stroke="#57453D" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M46 67 Q51 71 56 67" stroke="#B46F68" strokeWidth="2" fill="none" strokeLinecap="round" />
            <circle cx="34" cy="62" r="5" fill="#E6A59A" opacity=".45" />
            <circle cx="66" cy="62" r="5" fill="#E6A59A" opacity=".45" />
          </svg>
        </div>
      </section>

      <section className="mood-card">
        <div className="mood-content">
          <span className="small-heading">SKIN MOOD</span>
          <h2>Calm & Balanced</h2>
          <p>Keep following your routine.</p>
        </div>
        <div className="mood-illustration">🌿</div>
      </section>

      <section className={`scan-card ${loading ? 'scanning' : ''}`}>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={chooseImage}
        />

        {loading ? (
          <div className="scan-loading">
            <div className="scan-spinner">
              <span>✦</span>
            </div>
            <h2>Analyzing your skin...</h2>
            <p>Please wait while we prepare your skin report.</p>
            <div className="loading-dots">
              <span />
              <span />
              <span />
            </div>
          </div>
        ) : (
          <>
            <div className="scan-content">
              <h2>Ready to check<br />your skin?</h2>
              <p>Upload your face image and get AI-powered skin analysis.</p>

              <button onClick={() => fileInput.current?.click()}>
                <Icon name="camera" size={19} />
                Scan Your Skin
              </button>
            </div>

            <div className="scan-illustration" aria-hidden="true">
              <svg viewBox="0 0 150 150" width="145" height="145">
                <circle cx="75" cy="75" r="67" fill="#E5DFF4" />
                <rect x="37" y="38" width="76" height="88" rx="19" fill="#FFFDFB" />
                <rect x="47" y="48" width="56" height="68" rx="13" fill="#F5E8E1" />
                <circle cx="75" cy="76" r="20" fill="#EFC6A8" />
                <path d="M55 73 Q55 49 76 53 Q96 52 96 73 Q85 63 75 65 Q64 64 55 73Z" fill="#70594B" />
                <path d="M67 78h3M81 78h3" stroke="#57453D" strokeWidth="2" strokeLinecap="round" />
                <path d="M71 88 Q76 92 81 88" stroke="#B46F68" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M111 26l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#B8A9D8" />
                <path d="M30 95l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#A9BE94" />
              </svg>
            </div>

            {image && (
              <div className="scan-preview">
                <img src={image} alt="Selected face" />
              </div>
            )}
          </>
        )}
      </section>

      <section className="last-analysis">
        <div className="analysis-column">
          <span className="analysis-icon">
            <Icon name="history" size={23} />
          </span>
          <div>
            <small>Last Analysis</small>
            <strong>Not analysed yet</strong>
          </div>
        </div>

        <div className="analysis-column result-column">
          <small>Result</small>
          <strong>Waiting for analysis</strong>
        </div>
      </section>

      <section className="score-card">
        <span className="small-heading">✦ SKIN SCORE</span>
        <div className="score-content">
          <div className="score-circle">
            <div><strong>--</strong><small>/100</small></div>
          </div>
          <div className="score-message">
            <h3>Your Skin Progress</h3>
            <p>Your skin score will appear after your first analysis.</p>
            <div className="progress-line">
              <span /><span /><span /><span />
            </div>
          </div>
        </div>
      </section>

      <section className="quick-links">
        <button onClick={() => {
          setActiveTab('History')
          setShowHistory(true)
        }}>
          <Icon name="chart" size={27} />
          <strong>Progress<br />Tracker</strong>
          <small>See your journey</small>
        </button>

        <button onClick={() => setBlogPage('Tips')}>
          <Icon name="tips" size={27} />
          <strong>Skincare<br />Tips</strong>
          <small>Daily tips for you</small>
        </button>

        <button onClick={() => setBlogPage('Routine')}>
          <Icon name="routine" size={27} />
          <strong>Recommended<br />Routine</strong>
          <small>General skincare guide</small>
        </button>

        <button onClick={() => setBlogPage('Insights')}>
          <Icon name="insights" size={27} />
          <strong>Skin<br />Insights</strong>
          <small>Learn & understand</small>
        </button>
      </section>

      <section className="daily-tip">
        <span className="tip-plant">✿</span>
        <div>
          <span className="small-heading">DAILY TIP</span>
          <h3>{tip.title}</h3>
          <p>{tip.text}</p>
        </div>
        <span className="tip-sun">{tip.icon}</span>
      </section>

      <nav className="bottom-nav">
        {[
          ['Home', 'profile'],
          ['Scan', 'camera'],
          ['History', 'history'],
          ['Profile', 'profile']
        ].map(([label, icon]) => (
          <button
            key={label}
            className={activeTab === label ? 'active' : ''}
            onClick={() => {
              setActiveTab(label)

              if (label === 'Scan') {
                fileInput.current?.click()
              }

              if (label === 'History') {
                setShowHistory(true)
              }

              if (label === 'Profile') {
                setShowProfile(true)
              }
            }}
          >
            <Icon name={icon} size={22} />
            <small>{label}</small>
          </button>
        ))}
      </nav>
    </main>
  )
}