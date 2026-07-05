/**
 * 音委リフレクション フォーム用 Google Apps Script
 * フォームから送信されたデータをSpreadsheetに記録します
 */

// スクリプトプロパティからWeb AppのURLを取得してフロントエンドに返す
function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  // CORS対応
  var headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Credentials': 'true'
  };
  
  // e が undefined の場合は何もしない（setup関数などから呼び出された場合）
  if (!e) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: 'Invalid request: no event object'
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders(headers);
  }
  
  // OPTIONSリクエストへの対応（プリフライト）
  if (e.parameter && e.parameter.method == 'OPTIONS' || (e.postData && e.postData.contents == '')) {
    return ContentService.createTextOutput('')
      .setMimeType(ContentService.MimeType.TEXT)
      .setHeaders(headers);
  }
  
  try {
    // POSTデータの取得
    var rawData = e.postData && e.postData.contents ? e.postData.contents : '';
    
    if (!rawData) {
      // クエリパラメータからデータを取得（フォールバック）
      rawData = (e.parameter && e.parameter.data) || '';
    }
    
    var data = JSON.parse(rawData);
    var result = processFormData(data);
    
    // JSONP対応（callbackがある場合）
    var callback = e.parameter ? e.parameter.callback : null;
    if (callback) {
      return ContentService.createTextOutput(callback + '(' + JSON.stringify(result) + ')')
        .setMimeType(ContentService.MimeType.JAVASCRIPT)
        .setHeaders(headers);
    }
    
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON)
      .setHeaders(headers);
  } catch (error) {
    Logger.log('エラー: ' + error.toString());
    Logger.log('postData: ' + (e.postData ? JSON.stringify(e.postData) : 'null'));
    
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString(),
      message: 'データの処理中にエラーが発生しました'
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders(headers);
  }
}

/**
 * フォームデータを処理してSpreadsheetに記録
 */
function processFormData(data) {
  var sheet = getActiveSheet();
  
  // タイムスタンプ
  var timestamp = new Date();
  
  // 各対象者のチェック状態を取得
  var targets = data.targets || {};
  
  // 行データを作成
  var rowData = [
    timestamp,                                    // A: タイムスタンプ
    data.part || '',                              // B: パート
    data.song || '',                              // C: 曲名
    data.measure || '',                           // D: 小節番号/場所
    data.reflection ? 'Yes' : 'No',               // E: 音委リフレクション
    data.details || '',                           // U: 詳細
    targets.all ? '1' : '',                       // F: 全員
    targets.conductor ? '1' : '',                 // G: 指揮者
    targets.melody ? '1' : '',                    // H: メロディ
    targets.accompaniment ? '1' : '',             // I: 伴奏
    targets.obbligato ? '1' : '',                 // J: オブリガード/裏メロ
    targets.rhythm ? '1' : '',                    // K: リズム隊
    targets.flute ? '1' : '',                     // L: ふえぼえ
    targets.clarinet ? '1' : '',                  // M: クラリネット
    targets.sax ? '1' : '',                       // N: サックス
    targets.trumpet ? '1' : '',                   // O: トランペット
    targets.horn ? '1' : '',                      // P: ホルン
    targets.trombone ? '1' : '',                  // Q: トロンボーン
    targets.bass ? '1' : '',                      // R: バス
    targets.percussion ? '1' : '',                // S: パーカス
    data.otherTarget || ''                        // T: その他対象
    
    
  ];
  
  // データを行の末尾に追加
  sheet.appendRow(rowData);
  
  // 書式設定
  var lastRow = sheet.getLastRow();
  var range = sheet.getRange(lastRow, 1, 1, rowData.length);
  
  // タイムスタンプの書式設定
  sheet.getRange(lastRow, 1).setNumberFormat('yyyy/mm/dd HH:mm:ss');
  
  // 中央揃え
  range.setHorizontalAlignment('center');
  range.setVerticalAlignment('middle');
  
  // 罫線設定
  range.setBorder(true, true, true, true, true, true);
  
  return {
    success: true,
    message: 'データが正常に記録されました',
    timestamp: timestamp.toISOString()
  };
}

/**
 * 作業用シートを取得（なければ作成）
 */
function getActiveSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('リフレクションデータ');
  
  if (!sheet) {
    sheet = ss.insertSheet('リフレクションデータ');
    createHeaders(sheet);
  }
  
  return sheet;
}

/**
 * ヘッダー行を作成
 */
function createHeaders(sheet) {
  var headers = [
    'タイムスタンプ',
    'パート',
    '曲名',
    '小節番号/場所',
    '音委リフレクション',
    '全員',
    '指揮者',
    'メロディ',
    '伴奏',
    'オブリガード/裏メロ',
    'リズム隊',
    'ふえぼえ',
    'クラリネット',
    'サックス',
    'トランペット',
    'ホルン',
    'トロンボーン',
    'バス',
    'パーカス',
    'その他対象',
    '詳細'
    
  ];
  
  sheet.appendRow(headers);
  
  // ヘッダーの書式設定
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground('#4285f4');
  headerRange.setFontColor('#ffffff');
  headerRange.setFontWeight('bold');
  headerRange.setHorizontalAlignment('center');
  headerRange.setVerticalAlignment('middle');
  headerRange.setBorder(true, true, true, true, true, true);
  
  // 列幅の調整
  sheet.setColumnWidth(1, 150); // タイムスタンプ
  sheet.setColumnWidth(2, 120); // パート
  sheet.setColumnWidth(3, 150); // 曲名
  sheet.setColumnWidth(4, 150); // 小節番号/場所
  sheet.setColumnWidth(5, 60);  // 全員
  sheet.setColumnWidth(6, 60);  // 指揮者
  sheet.setColumnWidth(7, 60);  // メロディ
  sheet.setColumnWidth(8, 60);  // 伴奏
  sheet.setColumnWidth(9, 100); // オブリガード/裏メロ
  sheet.setColumnWidth(10, 60); // リズム隊
  sheet.setColumnWidth(11, 60); // ふえぼえ
  sheet.setColumnWidth(12, 80); // クラリネット
  sheet.setColumnWidth(13, 60); // サックス
  sheet.setColumnWidth(14, 80); // トランペット
  sheet.setColumnWidth(15, 60); // ホルン
  sheet.setColumnWidth(16, 80); // トロンボーン
  sheet.setColumnWidth(17, 60); // バス
  sheet.setColumnWidth(18, 60); // ーカス
  sheet.setColumnWidth(19, 120); // その他対象
  sheet.setColumnWidth(20, 300); // 詳細
  sheet.setColumnWidth(21, 120); // 音委リフレクション
  
  // 1行目を固定
  sheet.setFrozenRows(1);
}

/**
 * 初期設定用関数（手動で1回だけ実行）
 */
function setup() {
  var sheet = getActiveSheet();
  Logger.log('シートが準備されました: ' + sheet.getName());
}