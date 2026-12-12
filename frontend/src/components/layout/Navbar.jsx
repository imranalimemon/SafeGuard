import React, { useState, useEffect } from 'react';
import { isSoundMuted, setSoundMuted, playSafetyAlertSound, unlockAudio } from '../../utils/soundAlert';
import { NavLink, useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [isHalted, setIsHalted] = useState(false);
  const [isMuted, setIsMuted] = useState(isSoundMuted);

  const toggleSound = () => {
    unlockAudio();
    const next = !isMuted;
    setIsMuted(next);
    setSoundMuted(next);
    if (!next) {
      playSafetyAlertSound('Safety Vest, Helmet', true);
    }
  };

  const navItems = [
    { label: 'Live Stream', path: '/' },
    { label: 'Cameras', path: '/cameras' },
    { label: 'Violations Archive', path: '/violations' },
  ];

  const handleToggleEmergency = () => {
    if (isHalted) {
      setIsHalted(false);
      setShowEmergencyModal(false);
    } else {
      setShowEmergencyModal(true);
    }
  };

  const confirmEmergencyHalt = () => {
    setIsHalted(true);
    setShowEmergencyModal(false);
  };

  return (
    <>
      {/* ── Emergency Halt Modal ── */}
      {showEmergencyModal && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowEmergencyModal(false)}
        >
          <div
            className="rounded-xl max-w-md w-full p-6 flex flex-col gap-4 animate-scale-in"
            style={{ background: '#1c1917', border: '2px solid #FF2D55', boxShadow: '0 20px 40px rgba(255,45,85,0.3)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(255,45,85,0.2)', color: '#FF2D55' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>emergency</span>
              </div>
              <div>
                <h3 className="font-bold text-white text-base">EMERGENCY SAFETY HALT</h3>
                <p className="text-xs text-stone-400">Site-wide OSHA / HSE Interlock</p>
              </div>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              Triggering the <strong>Emergency Stop</strong> logs an acute life-safety violation, notifies on-site safety personnel, and flags all active monitoring feeds.
            </p>

            <div className="flex gap-2 justify-end mt-2">
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                className="px-4 py-2 rounded text-xs text-stone-300 hover:text-white transition-colors"
                style={{ background: '#292524' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmEmergencyHalt}
                className="px-4 py-2 rounded text-xs font-bold text-white transition-opacity hover:opacity-90"
                style={{ background: '#FF2D55' }}
              >
                DISPATCH EMERGENCY HALT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Emergency Halt Sticky Banner ── */}
      {isHalted && (
        <div
          className="fixed top-0 left-64 right-0 z-[60] py-2 px-6 flex items-center justify-between text-white animate-pulse"
          style={{ background: '#FF2D55' }}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">warning</span>
            <span className="text-xs font-bold uppercase tracking-wider font-mono">
              🚨 EMERGENCY SAFETY HALT ACTIVE — SITE SUPERVISOR NOTIFIED
            </span>
          </div>
          <button
            onClick={() => setIsHalted(false)}
            className="px-3 py-1 rounded bg-black/40 hover:bg-black/60 text-xs font-mono font-bold uppercase tracking-wider transition-colors"
          >
            Reset System Normal
          </button>
        </div>
      )}

      {/* ── Top Navbar ── */}
      <header
        className="fixed top-0 left-64 right-0 h-16 z-50 flex items-center justify-between px-6"
        style={{
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--color-outline-variant)',
        }}
      >
        {/* Left: Brand + Top Nav */}
        <div className="flex items-center gap-6">
          <span style={{ fontFamily: 'Geist, sans-serif', fontWeight: 900, fontSize: '18px', color: '#FF6B00', letterSpacing: '-0.01em' }}>
            SafeGuard AI
          </span>
          <div className="w-px h-5" style={{ background: 'var(--color-outline-variant)' }} />
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map(({ label, path }) => (
              <NavLink
                key={label}
                to={path}
                className={({ isActive }) =>
                  `font-body-sm transition-colors duration-150 ${
                    isActive ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-on-surface'
                  }`
                }
                style={{ fontSize: '14px' }}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 relative">
          {/* Emergency Stop Button */}
          <button
            onClick={handleToggleEmergency}
            className="flex items-center gap-2 px-4 py-1.5 rounded font-data-label uppercase tracking-wider hover:opacity-90 active:opacity-80 transition-opacity"
            style={{
              background: isHalted ? '#10B981' : '#FF2D55',
              color: '#fff',
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              fontWeight: 700,
            }}
            title={isHalted ? 'Click to resume normal monitoring' : 'Trigger site emergency stop'}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px', fontVariationSettings: "'FILL' 1" }}>
              {isHalted ? 'restart_alt' : 'emergency'}
            </span>
            {isHalted ? 'Resume Normal' : 'Emergency Stop'}
          </button>

          {/* Export Shortcut Button */}
          <button
            onClick={() => navigate('/violations')}
            className="px-4 py-1.5 rounded font-data-label uppercase tracking-wider transition-colors hover:text-on-surface hover:border-orange-400"
            style={{ border: '1px solid var(--color-outline)', color: 'var(--color-on-surface-variant)', fontSize: '11px', fontFamily: 'JetBrains Mono, monospace', background: 'transparent' }}
            title="Go to Violations Export & Reports"
          >
            Export
          </button>

          <div className="w-px h-5" style={{ background: 'var(--color-outline-variant)', marginLeft: '4px' }} />

          {/* Audio Alarm Toggle */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-full transition-colors hover:text-on-surface"
            style={{ color: isMuted ? 'var(--color-outline)' : '#FF6B00' }}
            title={isMuted ? 'Site Audio Alarm: MUTED (Click to Enable)' : 'Site Audio Alarm: ACTIVE (Click to Mute)'}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
              {isMuted ? 'volume_off' : 'volume_up'}
            </span>
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => { setShowNotifications(!showNotifications); setShowProfile(false); }}
              className="p-2 rounded-full transition-colors hover:text-on-surface relative"
              style={{ color: 'var(--color-on-surface-variant)' }}
              title="Site safety notifications"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            </button>

            {/* Notifications Popover */}
            {showNotifications && (
              <div
                className="absolute right-0 mt-2 w-80 rounded-lg p-3 shadow-xl animate-scale-in z-50"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}
              >
                <div className="flex justify-between items-center pb-2 mb-2 border-b border-outline-variant">
                  <span className="text-xs font-bold font-mono text-on-surface">SITE SAFETY ALERTS</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-500 font-mono">Live</span>
                </div>
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  <div className="p-2 rounded bg-surface-container text-xs flex flex-col gap-0.5 cursor-pointer hover:bg-surface-container-high transition-colors" onClick={() => { setShowNotifications(false); navigate('/violations'); }}>
                    <div className="flex justify-between font-bold text-red-500 text-[11px]">
                      <span>Missing: Face Mask</span>
                      <span className="text-[10px] text-stone-400">Just now</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant">Worker in Sector 7G missing facial PPE.</span>
                  </div>
                  <div className="p-2 rounded bg-surface-container text-xs flex flex-col gap-0.5 cursor-pointer hover:bg-surface-container-high transition-colors" onClick={() => { setShowNotifications(false); navigate('/violations'); }}>
                    <div className="flex justify-between font-bold text-red-500 text-[11px]">
                      <span>Missing: Helmet, Safety Vest</span>
                      <span className="text-[10px] text-stone-400">Live Camera</span>
                    </div>
                    <span className="text-[11px] text-on-surface-variant">Personnel detected without head & torso protection.</span>
                  </div>
                </div>
                <div className="pt-2 mt-2 border-t border-outline-variant text-center">
                  <button
                    onClick={() => { setShowNotifications(false); navigate('/violations'); }}
                    className="text-xs text-primary font-bold hover:underline"
                  >
                    View All In Violations Archive &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile Icon */}
          <div className="relative">
            <button
              onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
              className="p-2 rounded-full transition-colors hover:text-on-surface"
              style={{ color: 'var(--color-on-surface-variant)' }}
              title="Operator profile"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>account_circle</span>
            </button>

            {/* Profile Popover */}
            {showProfile && (
              <div
                className="absolute right-0 mt-2 w-64 rounded-lg p-4 shadow-xl animate-scale-in z-50"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-outline-variant)' }}
              >
                <div className="flex items-center gap-3 pb-3 mb-3 border-b border-outline-variant">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                    IA
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-on-surface">Imran Ali</h4>
                    <p className="text-[10px] text-on-surface-variant">Lead HSE Safety Officer</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1 text-[11px] text-on-surface-variant mb-3 font-mono">
                  <div className="flex justify-between">
                    <span>Role:</span>
                    <span className="text-on-surface font-bold">Admin</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Terminal:</span>
                    <span className="text-green-500 font-bold">Active Station</span>
                  </div>
                </div>
                <button
                  onClick={() => { setShowProfile(false); navigate('/settings'); }}
                  className="w-full py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-xs font-bold text-on-surface transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">tune</span>
                  System Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;
