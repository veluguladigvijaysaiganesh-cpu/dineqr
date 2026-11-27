// ==============================================================================
// WEB AUDIO API NOTIFICATION SOUND GENERATOR
// Crystal clear incoming order chimes without external mp3 dependencies
// ==============================================================================
class SoundNotificationService {
    audioCtx = null;
    isEnabled = true;
    constructor() {
        // Lazy audio context creation upon user interaction
    }
    getAudioContext() {
        if (typeof window === 'undefined')
            return null;
        if (!this.audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.audioCtx = new AudioContextClass();
            }
        }
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        return this.audioCtx;
    }
    setEnabled(enabled) {
        this.isEnabled = enabled;
    }
    getEnabled() {
        return this.isEnabled;
    }
    /**
     * Plays a pleasant double-chime ding for new incoming orders
     */
    playNewOrderChime() {
        if (!this.isEnabled)
            return;
        try {
            const ctx = this.getAudioContext();
            if (!ctx)
                return;
            const now = ctx.currentTime;
            // Note 1: E5 (659.25 Hz)
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(659.25, now);
            gain1.gain.setValueAtTime(0, now);
            gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
            gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start(now);
            osc1.stop(now + 0.5);
            // Note 2: A5 (880.00 Hz) - higher bell chime
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(880.0, now + 0.15);
            gain2.gain.setValueAtTime(0, now + 0.15);
            gain2.gain.linearRampToValueAtTime(0.35, now + 0.2);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start(now + 0.15);
            osc2.stop(now + 0.8);
        }
        catch (e) {
            console.warn('Audio play error:', e);
        }
    }
    /**
     * Plays a quick confirmation beep for status change actions
     */
    playStatusBeep() {
        if (!this.isEnabled)
            return;
        try {
            const ctx = this.getAudioContext();
            if (!ctx)
                return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, now); // C5
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.2);
        }
        catch (e) { }
    }
}
export const soundAlert = new SoundNotificationService();
//# sourceMappingURL=audioAlert.js.map