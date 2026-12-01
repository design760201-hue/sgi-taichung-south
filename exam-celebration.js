(() => {
    'use strict';
    // 台灣時間 2026/12/6（日）中午12:00停止顯示。
    const endsAt = Date.parse('2026-12-06T12:00:00+08:00');
    const dialog = document.getElementById('exam-celebration');
    if (!dialog) return;
    const closeButtons = dialog.querySelectorAll('.exam-celebration-close');
    let expiryTimer;
    const close = () => {
        clearTimeout(expiryTimer);
        if (dialog.open) dialog.close();
        document.body.classList.remove('exam-celebration-open');
    };
    const open = () => {
        clearTimeout(expiryTimer);
        if (Date.now() >= endsAt) {
            close();
            return;
        }
        if (!dialog.open) {
            dialog.showModal();
            document.body.classList.add('exam-celebration-open');
            closeButtons[0].focus({ preventScroll: true });
        }
        expiryTimer = setTimeout(() => {
            if (Date.now() >= endsAt) close();
            else open();
        }, Math.min(endsAt - Date.now(), 2147483647));
    };
    closeButtons.forEach(button => button.addEventListener('click', close));
    dialog.addEventListener('close', () => {
        clearTimeout(expiryTimer);
        document.body.classList.remove('exam-celebration-open');
    });
    document.addEventListener('visibilitychange', () => {
        if (Date.now() >= endsAt) close();
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) open();
    });
    // 到期前不存放關閉記錄，每次進站均顯示。
    open();
})();
