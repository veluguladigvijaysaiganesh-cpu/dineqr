declare class SoundNotificationService {
    private audioCtx;
    private isEnabled;
    constructor();
    private getAudioContext;
    setEnabled(enabled: boolean): void;
    getEnabled(): boolean;
    /**
     * Plays a pleasant double-chime ding for new incoming orders
     */
    playNewOrderChime(): void;
    /**
     * Plays a quick confirmation beep for status change actions
     */
    playStatusBeep(): void;
}
export declare const soundAlert: SoundNotificationService;
export {};
//# sourceMappingURL=audioAlert.d.ts.map