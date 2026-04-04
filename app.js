/**
 * 音委リフレクション フォーム アプリケーション
 */

// アプリケーションの状態
const state = {
    currentStep: 1,
    part: '',
    song: '',
    measure: '',
    targets: {},
    otherTarget: '',
    details: '',
    reflection: true
};

// DOM要素の取得
const elements = {
    // ステップ
    step1: document.getElementById('step1'),
    step2: document.getElementById('step2'),
    step3: document.getElementById('step3'),
    successMessage: document.getElementById('successMessage'),

    // プログレスバー
    progressSteps: document.querySelectorAll('.progress-step'),

    // フォーム要素
    partSelect: document.getElementById('part'),
    songSelect: document.getElementById('song'),
    measureInput: document.getElementById('measure'),
    otherTargetInput: document.getElementById('otherTarget'),
    otherTargetGroup: document.getElementById('otherTargetGroup'),
    detailsTextarea: document.getElementById('details'),
    reflectionRadios: document.getElementsByName('reflection'),
    targetCheckboxes: document.getElementsByName('targets'),

    // 表示要素
    displayPart: document.getElementById('displayPart'),
    displayPart2: document.getElementById('displayPart2'),
    displaySong: document.getElementById('displaySong'),
    successTimestamp: document.getElementById('successTimestamp'),

    // ボタン
    toStep2Btn: document.getElementById('toStep2'),
    toStep3Btn: document.getElementById('toStep3'),
    backToStep1Btn: document.getElementById('backToStep1'),
    backToStep2Btn: document.getElementById('backToStep2'),
    submitBtn: document.getElementById('submit'),
    continueBtn: document.getElementById('continueBtn'),
    retryBtn: document.getElementById('retryBtn'),

    // メッセージ
    loading: document.getElementById('loading'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText')
};

// ステップ表示の切り替え
function showStep(stepNumber) {
    // すべてのステップを非表示
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.remove('active');
    });

    // プログレスバーの更新
    elements.progressSteps.forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 < stepNumber) {
            step.classList.add('completed');
        } else if (index + 1 === stepNumber) {
            step.classList.add('active');
        }
    });

    // 指定されたステップを表示
    const stepElement = document.getElementById(`step${stepNumber}`);
    if (stepElement) {
        stepElement.classList.add('active');
    }

    state.currentStep = stepNumber;
}

// ステップ1 → 2
function goToStep2() {
    state.part = elements.partSelect.value;
    elements.displayPart.textContent = state.part;
    elements.displayPart2.textContent = state.part;
    showStep(2);
}

// ステップ2 → 3
function goToStep3() {
    state.song = elements.songSelect.value;
    elements.displaySong.textContent = state.song;
    showStep(3);
}

// ステップ2 → 1
function backToStep1() {
    showStep(1);
}

// ステップ3 → 2
function backToStep2() {
    showStep(2);
}

// 送信処理
async function submitForm() {
    // バリデーション
    state.measure = elements.measureInput.value.trim();
    if (!state.measure) {
        alert('小節番号や場所を入力してください');
        elements.measureInput.focus();
        return;
    }

    // 対象者の取得
    state.targets = {};
    elements.targetCheckboxes.forEach(checkbox => {
        if (checkbox.checked) {
            state.targets[checkbox.value] = true;
        }
    });

    // 少なくとも1つ選択されているか確認
    if (Object.keys(state.targets).length === 0) {
        alert('伝えたい対象者を少なくとも1つ選択してください');
        return;
    }

    // 「その他」が選択されている場合
    state.otherTarget = '';
    if (state.targets.other) {
        state.otherTarget = elements.otherTargetInput.value.trim();
        if (!state.otherTarget) {
            alert('その他の対象者を入力してください');
            elements.otherTargetInput.focus();
            return;
        }
    }

    // 詳細
    state.details = elements.detailsTextarea.value.trim();

    // 音委リフレクション
    for (const radio of elements.reflectionRadios) {
        if (radio.checked) {
            state.reflection = radio.value === 'yes';
            break;
        }
    }

    // ローディング表示
    elements.loading.classList.remove('hidden');

    // データ作成
    const formData = {
        part: state.part,
        song: state.song,
        measure: state.measure,
        targets: state.targets,
        otherTarget: state.otherTarget,
        details: state.details,
        reflection: state.reflection
    };

    try {
        // Google Apps Scriptに送信
        // no-corsモードではレスポンスが読めないため、redirect: 'follow' を使用
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30秒タイムアウト

        const response = await fetch(GAS_WEB_APP_URL, {
            method: 'POST',
            mode: 'no-cors',
            redirect: 'follow',
            keepalive: true,
            signal: controller.signal,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        clearTimeout(timeoutId);

        // no-corsの場合、response.type は 'opaque' になり、status は 0 になる
        // エラーでなければ成功とみなす
        if (response.type === 'opaque' || response.ok) {
            // 成功表示
            showSuccessMessage();
        } else {
            throw new Error('レスポンスエラー: ' + response.status);
        }

    } catch (error) {
        console.error('送信エラー:', error);
        if (error.name === 'AbortError') {
            showError('送信がタイムアウトしました。インターネット接続を確認してください。');
        } else {
            showError('通信中にエラーが発生しました。インターネット接続を確認してください。');
        }
    } finally {
        elements.loading.classList.add('hidden');
    }
}

// 成功メッセージ表示
function showSuccessMessage() {
    const now = new Date();
    const timestamp = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    elements.successTimestamp.textContent = `送信時刻: ${timestamp}`;

    // すべてのステップを非表示にして成功メッセージを表示
    document.querySelectorAll('.form-step').forEach(step => {
        step.classList.remove('active');
    });
    elements.successMessage.classList.add('active');

    // プログレスバーをすべて完了状態に
    elements.progressSteps.forEach(step => {
        step.classList.remove('active');
        step.classList.add('completed');
    });
}

// エラー表示
function showError(message) {
    elements.errorText.textContent = message;
    elements.errorMessage.classList.remove('hidden');
}

// エラーを閉じる
function closeError() {
    elements.errorMessage.classList.add('hidden');
}

// 続けて入力（画面3に戻る）
function continueInput() {
    // 画面3のフォームをリセット
    elements.measureInput.value = '';
    elements.detailsTextarea.value = '';
    elements.otherTargetInput.value = '';
    elements.otherTargetGroup.classList.add('hidden');

    // チェックボックスをすべて外す
    elements.targetCheckboxes.forEach(checkbox => {
        checkbox.checked = false;
    });

    // Yesをデフォルトに
    elements.reflectionRadios[0].checked = true;

    // 画面3を表示
    showStep(3);
}

// パート選択時のボタン有効/無効制御
function handlePartChange() {
    elements.toStep2Btn.disabled = !elements.partSelect.value;
}

// 曲名選択時のボタン有効/無効制御
function handleSongChange() {
    elements.toStep3Btn.disabled = !elements.songSelect.value;
}

// 「その他」チェックボックスの表示/非表示
function handleTargetChange() {
    const otherChecked = Array.from(elements.targetCheckboxes).some(
        checkbox => checkbox.value === 'other' && checkbox.checked
    );

    if (otherChecked) {
        elements.otherTargetGroup.classList.remove('hidden');
    } else {
        elements.otherTargetGroup.classList.add('hidden');
        elements.otherTargetInput.value = '';
    }
}

// イベントリスナーの設定
function initEventListeners() {
    // ステップ移動
    elements.toStep2Btn.addEventListener('click', goToStep2);
    elements.toStep3Btn.addEventListener('click', goToStep3);
    
    // 戻るボタン（上部と下部の両方）
    const backToStep1Btns = document.querySelectorAll('#backToStep1, #backToStep1Bottom');
    backToStep1Btns.forEach(btn => btn.addEventListener('click', backToStep1));
    
    const backToStep2Btns = document.querySelectorAll('#backToStep2, #backToStep2Bottom');
    backToStep2Btns.forEach(btn => btn.addEventListener('click', backToStep2));
    
    elements.submitBtn.addEventListener('click', submitForm);
    elements.continueBtn.addEventListener('click', continueInput);
    elements.retryBtn.addEventListener('click', closeError);

    // フォーム変更検知
    elements.partSelect.addEventListener('change', handlePartChange);
    elements.songSelect.addEventListener('change', handleSongChange);
    elements.targetCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', handleTargetChange);
    });
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();

    // URLにGAS_WEB_APP_URLが設定されているか確認
    if (GAS_WEB_APP_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE') {
        console.warn('config.jsにGoogle Apps Script Web AppのURLを設定してください');
        alert('設定が必要です。config.jsファイルにGoogle Apps Script Web AppのURLを設定してください。');
    }
});