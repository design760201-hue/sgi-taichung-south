(() => {
    'use strict';
    const dialog = document.getElementById('exam-celebration');
    if (!dialog) return;
    const closeButtons = dialog.querySelectorAll('.exam-celebration-close');
    const close = () => {
        if (dialog.open) dialog.close();
        document.body.classList.remove('exam-celebration-open');
    };
    const open = () => {
        if (!dialog.open) {
            dialog.showModal();
            document.body.classList.add('exam-celebration-open');
            closeButtons[0].focus({ preventScroll: true });
        }
    };
    closeButtons.forEach(button => button.addEventListener('click', close));
    dialog.addEventListener('close', () => document.body.classList.remove('exam-celebration-open'));
    window.addEventListener('pageshow', event => {
        if (event.persisted) open();
    });
    // 不存放關閉記錄，每次進站均顯示；未設定自動下架日期。
    open();
})();
