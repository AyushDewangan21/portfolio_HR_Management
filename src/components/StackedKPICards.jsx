import { useState } from 'react'
import { UserCheck, Clock, UserX, AlertCircle, Sparkles, Layers, Grid, ChevronRight, TrendingUp } from 'lucide-react'

const CARDS = [
    {
        id: 'Present',
        title: 'Present',
        subtitle: 'Employees Today',
        icon: UserCheck,
        accentColor: '#10b981',
        accentLight: '#34d399',
        bgFrom: '#052e16',
        bgTo: '#0f172a',
        badgeText: 'On Time',
    },
    {
        id: 'Late',
        title: 'Late Arrivals',
        subtitle: 'After 10:10 AM',
        icon: Clock,
        accentColor: '#f59e0b',
        accentLight: '#fbbf24',
        bgFrom: '#1c1100',
        bgTo: '#0f172a',
        badgeText: 'Delayed',
    },
    {
        id: 'Absent',
        title: 'Absent',
        subtitle: 'No log today',
        icon: UserX,
        accentColor: '#f43f5e',
        accentLight: '#fb7185',
        bgFrom: '#1f0010',
        bgTo: '#0f172a',
        badgeText: 'Missing',
    },
    {
        id: 'Half Day',
        title: 'Half Day',
        subtitle: 'Partial attendance',
        icon: AlertCircle,
        accentColor: '#eab308',
        accentLight: '#fde047',
        bgFrom: '#1a1200',
        bgTo: '#0f172a',
        badgeText: 'Partial',
    },
]

// We render cards bottom-to-top: index 3 is the "back" card, index 0 is the "front" top card
// Stack offset: each card behind is shifted down-right and slightly scaled down
function getStackTransform(stackPos, total, isHovered, isActive) {
    // stackPos: 0 = topmost visible card (front), total-1 = backmost
    const step = 12      // px shift per card
    const scaleStep = 0.045
    const scale = 1 - stackPos * scaleStep

    const tx = stackPos * step
    const ty = stackPos * step

    if (isActive) {
        // Fly out to the right and slightly forward
        return {
            transform: `translate(${tx + 80}px, ${ty - 40}px) scale(${scale}) rotateX(-8deg)`,
            opacity: 1,
            zIndex: 100,
            boxShadow: `0 40px 80px -10px rgba(0,0,0,0.7), 0 0 0 1.5px rgba(255,255,255,0.12), 0 0 40px 4px rgba(255,255,255,0.06)`,
        }
    }
    if (isHovered) {
        return {
            transform: `translate(${tx - 14}px, ${ty - 16}px) scale(${scale + 0.02})`,
            opacity: 1,
            zIndex: total - stackPos + 5,
            boxShadow: `0 28px 60px -8px rgba(0,0,0,0.65), 0 0 0 1.5px rgba(255,255,255,0.14)`,
        }
    }
    return {
        transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
        opacity: 1 - stackPos * 0.08,
        zIndex: total - stackPos,
        boxShadow: `0 ${12 + stackPos * 4}px ${30 + stackPos * 8}px -6px rgba(0,0,0,0.55)`,
    }
}

function KPICard({ card, value, subtext, stackPos, total, isHovered, isActive, onClick, onHover, onLeave }) {
    const style = getStackTransform(stackPos, total, isHovered, isActive)
    const Icon = card.icon

    return (
        <div
            onClick={onClick}
            onMouseEnter={onHover}
            onMouseLeave={onLeave}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                borderRadius: '20px',
                cursor: 'pointer',
                willChange: 'transform, opacity',
                transition: 'transform 0.42s cubic-bezier(0.34, 1.46, 0.64, 1), opacity 0.35s ease, box-shadow 0.35s ease',
                ...style,
            }}
        >
            {/* Card surface — NO backdrop-blur to keep text crisp */}
            <div
                style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    background: `linear-gradient(145deg, ${card.bgFrom} 0%, ${card.bgTo} 100%)`,
                    border: `1.5px solid rgba(255,255,255,0.09)`,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)',
                }}
            >
                {/* Top specular sheen line */}
                <div style={{
                    position: 'absolute', top: 0, left: 0, right: 0, height: '1.5px',
                    background: `linear-gradient(90deg, transparent, ${card.accentLight}88, transparent)`
                }} />

                {/* Subtle inner glow at bottom */}
                <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0, height: '80px',
                    background: `linear-gradient(0deg, ${card.accentColor}18 0%, transparent 100%)`
                }} />

                {/* Animated accent corner sweep */}
                {isHovered && (
                    <div style={{
                        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                        background: `radial-gradient(ellipse at 10% 10%, ${card.accentColor}22 0%, transparent 60%)`,
                        borderRadius: '20px', pointerEvents: 'none',
                    }} />
                )}

                {/* Card Content */}
                <div style={{ position: 'relative', padding: '22px 24px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 10 }}>
                    {/* Top row */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            {/* Icon box */}
                            <div style={{
                                padding: '10px',
                                borderRadius: '12px',
                                background: `${card.accentColor}20`,
                                border: `1px solid ${card.accentColor}44`,
                                color: card.accentColor,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                flexShrink: 0,
                            }}>
                                <Icon size={22} strokeWidth={2} />
                            </div>
                            <div>
                                <p style={{ fontSize: '11px', color: 'rgba(148,163,184,0.9)', fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '2px' }}>
                                    {card.subtitle}
                                </p>
                                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#fff', margin: 0, lineHeight: 1.2 }}>
                                    {card.title}
                                </h3>
                            </div>
                        </div>
                        {/* Live badge */}
                        <span style={{
                            fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                            padding: '4px 10px', borderRadius: '999px',
                            background: `${card.accentColor}22`,
                            border: `1px solid ${card.accentColor}55`,
                            color: card.accentLight,
                        }}>
                            {card.badgeText}
                        </span>
                    </div>

                    {/* Bottom row */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                        <div>
                            <p style={{ fontSize: '46px', fontWeight: 800, color: '#fff', lineHeight: 1, letterSpacing: '-0.03em', margin: 0 }}>
                                {value ?? 0}
                            </p>
                            <p style={{ fontSize: '12px', color: 'rgba(148,163,184,0.75)', marginTop: '4px' }}>
                                {subtext}
                            </p>
                        </div>
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '4px',
                            fontSize: '12px', fontWeight: 600,
                            color: card.accentLight,
                            opacity: isHovered ? 1 : 0.6,
                            transition: 'opacity 0.25s ease',
                        }}>
                            <span>View</span>
                            <ChevronRight size={14} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function StackedKPICards({ todayAttendance, presentCount, lateCount, onSelectCard }) {
    const [hoveredIndex, setHoveredIndex] = useState(null)
    const [activeId, setActiveId] = useState(null)
    const [viewMode, setViewMode] = useState('stack')

    const values = {
        Present: { value: todayAttendance.present, subtext: `${presentCount} on-time • ${lateCount} late` },
        Late: { value: todayAttendance.late, subtext: 'Clocked in after 10:10 AM' },
        Absent: { value: todayAttendance.absent, subtext: 'No attendance log today' },
        'Half Day': { value: todayAttendance.halfDay, subtext: 'Marked on half day status' },
    }

    const handleClick = (card) => {
        setActiveId(card.id)
        setTimeout(() => {
            onSelectCard(card.id)
            setActiveId(null)
        }, 420)
    }

    return (
        <div className="mb-8">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={18} color="#22d3ee" style={{ animation: 'pulse 2s infinite' }} />
                    <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9', letterSpacing: '0.02em', margin: 0 }}>
                        Attendance Key Performance Indicators
                    </h2>
                </div>
                {/* View Toggle */}
                <div style={{
                    display: 'flex', gap: '4px', padding: '4px',
                    background: 'rgba(15,23,42,0.85)', borderRadius: '12px',
                    border: '1px solid rgba(51,65,85,0.8)',
                }}>
                    {[
                        { mode: 'stack', label: '3D Stack', Icon: Layers },
                        { mode: 'grid', label: 'Grid', Icon: Grid },
                    ].map(({ mode, label, Icon: Ic }) => (
                        <button
                            key={mode}
                            onClick={() => setViewMode(mode)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: '6px',
                                padding: '6px 14px', borderRadius: '8px', border: 'none',
                                fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                background: viewMode === mode ? 'rgba(34,211,238,0.18)' : 'transparent',
                                color: viewMode === mode ? '#67e8f9' : 'rgba(148,163,184,0.85)',
                                outline: viewMode === mode ? '1px solid rgba(34,211,238,0.35)' : 'none',
                            }}
                        >
                            <Ic size={13} />
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {viewMode === 'stack' ? (
                <div style={{
                    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px',
                    background: 'rgba(15,23,42,0.6)', borderRadius: '24px',
                    border: '1px solid rgba(51,65,85,0.7)',
                    padding: '32px 28px', alignItems: 'center',
                    boxShadow: '0 32px 64px -16px rgba(0,0,0,0.5)',
                }}>
                    {/* Left: 3D Card Stack */}
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
                        {/* Outer wrapper for perspective */}
                        <div
                            style={{
                                position: 'relative',
                                width: '360px',
                                height: '220px',
                                // Perspective applied here for isometric feel
                                perspective: '900px',
                                perspectiveOrigin: '50% 30%',
                            }}
                            onMouseLeave={() => setHoveredIndex(null)}
                        >
                            {/* Render back-to-front: last card is background */}
                            {[...CARDS].reverse().map((card, reversedPos) => {
                                // stackPos 0 = topmost (front card), higher = further back
                                const stackPos = CARDS.length - 1 - reversedPos
                                const originalIndex = CARDS.findIndex(c => c.id === card.id)
                                const isHovered = hoveredIndex === originalIndex
                                const isActive = activeId === card.id
                                const { value, subtext } = values[card.id]

                                return (
                                    <KPICard
                                        key={card.id}
                                        card={card}
                                        value={value}
                                        subtext={subtext}
                                        stackPos={stackPos}
                                        total={CARDS.length}
                                        isHovered={isHovered}
                                        isActive={isActive}
                                        onClick={() => handleClick(card)}
                                        onHover={() => setHoveredIndex(originalIndex)}
                                        onLeave={() => setHoveredIndex(null)}
                                    />
                                )
                            })}
                        </div>
                    </div>

                    {/* Right: Selector List */}
                    <div>
                        <p style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(148,163,184,0.6)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '12px' }}>
                            Hover or click to interact
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {CARDS.map((card, idx) => {
                                const Icon = card.icon
                                const isH = hoveredIndex === idx
                                const { value, subtext } = values[card.id]

                                return (
                                    <div
                                        key={card.id}
                                        onMouseEnter={() => setHoveredIndex(idx)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                        onClick={() => handleClick(card)}
                                        style={{
                                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                            padding: '12px 14px', borderRadius: '14px', cursor: 'pointer',
                                            border: `1.5px solid ${isH ? card.accentColor + '66' : 'rgba(51,65,85,0.7)'}`,
                                            background: isH ? `${card.accentColor}0f` : 'rgba(15,23,42,0.5)',
                                            transform: isH ? 'translateX(5px)' : 'translateX(0px)',
                                            transition: 'all 0.25s cubic-bezier(0.34, 1.46, 0.64, 1)',
                                            boxShadow: isH ? `0 4px 24px ${card.accentColor}22` : 'none',
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{
                                                padding: '8px', borderRadius: '10px',
                                                background: `${card.accentColor}18`,
                                                border: `1px solid ${card.accentColor}33`,
                                                color: card.accentColor,
                                                display: 'flex',
                                            }}>
                                                <Icon size={16} strokeWidth={2.2} />
                                            </div>
                                            <div>
                                                <p style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>{card.title}</p>
                                                <p style={{ fontSize: '11px', color: 'rgba(148,163,184,0.65)', margin: 0 }}>{subtext}</p>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <span style={{ fontSize: '26px', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>{value ?? 0}</span>
                                            <div style={{
                                                width: '30px', height: '30px', borderRadius: '50%',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                background: isH ? card.accentColor : 'rgba(30,41,59,0.9)',
                                                color: isH ? '#0f172a' : 'rgba(148,163,184,0.8)',
                                                transition: 'all 0.22s ease',
                                                transform: isH ? 'scale(1.12)' : 'scale(1)',
                                            }}>
                                                <ChevronRight size={15} />
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            ) : (
                /* Grid View */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px' }}>
                    {CARDS.map((card) => {
                        const Icon = card.icon
                        const { value, subtext } = values[card.id]
                        const isH = hoveredIndex === CARDS.indexOf(card)

                        return (
                            <div
                                key={card.id}
                                onMouseEnter={() => setHoveredIndex(CARDS.indexOf(card))}
                                onMouseLeave={() => setHoveredIndex(null)}
                                onClick={() => handleClick(card)}
                                style={{
                                    borderRadius: '18px', padding: '22px 20px',
                                    background: `linear-gradient(145deg, ${card.bgFrom} 0%, #0f172a 100%)`,
                                    border: `1.5px solid ${isH ? card.accentColor + '55' : 'rgba(51,65,85,0.7)'}`,
                                    cursor: 'pointer',
                                    transform: isH ? 'translateY(-6px) scale(1.01)' : 'translateY(0px) scale(1)',
                                    boxShadow: isH ? `0 20px 50px ${card.accentColor}22, 0 0 0 1px ${card.accentColor}22` : '0 8px 24px rgba(0,0,0,0.4)',
                                    transition: 'all 0.3s cubic-bezier(0.34, 1.46, 0.64, 1)',
                                    position: 'relative', overflow: 'hidden',
                                }}
                            >
                                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '1px', background: `linear-gradient(90deg, transparent, ${card.accentLight}88, transparent)` }} />
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                                    <div style={{ padding: '10px', borderRadius: '12px', background: `${card.accentColor}1a`, border: `1px solid ${card.accentColor}33`, color: card.accentColor }}>
                                        <Icon size={22} strokeWidth={2} />
                                    </div>
                                    <TrendingUp size={14} color="rgba(148,163,184,0.4)" />
                                </div>
                                <p style={{ fontSize: '36px', fontWeight: 800, color: '#fff', margin: '0 0 4px 0', letterSpacing: '-0.03em' }}>{value ?? 0}</p>
                                <p style={{ fontSize: '13px', fontWeight: 600, color: '#cbd5e1', margin: '0 0 4px 0' }}>{card.title}</p>
                                <p style={{ fontSize: '11px', color: 'rgba(148,163,184,0.6)', margin: 0 }}>{subtext}</p>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
