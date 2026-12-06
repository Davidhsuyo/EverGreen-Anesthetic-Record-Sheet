# EVERGREEN / CLINICAL CURRENT — 審查包

獨立分支：`design/clinical-current-20261206`。正式環境未更新。

本輪選擇B臨床編輯式的病患優先結構，整合C工業節制的線階與低噪音。主張以數值、字體尺度和對齊建立人格，橘色只作入口提示。沒有把競選視覺資產搬進病歷。

- [原始研究、來源及10條DNA](RESEARCH.md)
- [A/B/C構圖比較與截圖](EXPLORATIONS.md)
- [最終Design System及維護方式](DESIGN_SYSTEM.md)
- [尺寸、對比、功能測試、限制及回滾](VALIDATION.md)

## 改善前

![改善前1366×768](screenshots/baseline-1366.jpg)

## 整合版

![整合版1366×768](screenshots/final-1366.jpg)

## 預覽與重現

執行`python tests/clinical-current/build-preview.py`生成dist。預覽dist/index.html可切換改善前、A/B/C與整合版，支援3種桌面尺寸與125%/150%縮放等效。點「載入測試資料」會用原登錄流程建立4筆合成資料，與正式病歷的儲存空間分開。

執行`python tests/clinical-current/verify.py`檢查原碼隔離及已保存的瀏覽器證據，`node --check themes/clinical-current.js`檢查語法。證據不是Windows／舊LCD或原生zoom認證；原生檔案下載、最終PDF與長時間院內試用仍待驗收。
