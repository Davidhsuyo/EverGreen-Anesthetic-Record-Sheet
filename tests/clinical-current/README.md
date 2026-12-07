# Clinical Current 回歸測試（開發用，不影響 App）

測試以 Playwright 開啟 `index.html`，攔截 Chart.js CDN 請求並改用本地 `node_modules/chart.js`，再透過真實 UI 輸入一個病例。

```bash
cd tests/clinical-current
npm install                       # 需要可用的 Chromium（npx playwright install chromium）
cp ../../index.html after.html    # 待測版本
git show <基準commit>:index.html > baseline.html

# 1. 截圖：模式清單、viewport、縮放（第 6 個參數）
node harness.js after.html out shots ocean 1366x768,1600x900,1920x1080
node harness.js after.html out shots ocean 1366x768 1.25
# 2. 功能輸出（serialize / CSV / JSON / 摘要 / 圖表 / 刻度 / Tab 順序）
node harness.js baseline.html base func ocean,earth,classic,contrast,dark,white
node harness.js after.html    aft  func ocean,earth,classic,contrast,dark,white
#    → 比對 base/func.json 與 aft/func.json
# 3. 圖表還原、狀態、長輩模式、無橘色、手機
node extras.js after.html xt
# 4. axe-core 對比稽核
node axe.js baseline.html after.html
# 5. token 對比表
python3 contrast.py
# 6. 列印／PDF（PDF 匯出即 window.print()）：兩版各跑一次，比對 *_print.png 像素與 *_print.pdf 文字
node harness.js baseline.html pb print ocean,earth,contrast
node harness.js after.html    pa print ocean,earth,contrast
# 8. 風格主題（夜航／瑞士／病歷簿／藍圖／孔版／鉛字／幾何／機台／典藏／夜班）：
#    模式清單換成 dark,white,paper,linen,warmgray,coolgray,greige,softgray,parchment,dimgray 重跑 1–6
#    人工對比檢查：MODES=dark,white,... node theme_contrast_review.js after.html
#    主題之間切換的圖表選項（每一步等於該主題原生值、最後回到大地與原生相同、列印時為原值）
node theme_switch.js after.html
# 7. 病患識別條：未填/填入後的內容、切換模式移除與重建、列印隱藏、不改動病患欄位
node idstrip.js after.html
# 9. PDF 輸出版面：短手術／40 筆長手術／多開空白頁三種情境印成 A3 PDF。
#    檢查列印格寬 ≥ 47px、afterprint 後無殘留標記、格子 DOM 不變、無 console error；
#    頁數與各頁內容請用 pdfinfo / pdftotext / pdftoppm 比對新舊版
node print_layout.js after.html out_print
```

其他主題的像素比對：分別以 baseline.html 與 after.html 執行 `shots` 再逐張比較。存檔列的即時時鐘（約 x 1270–1350、y 85–100 @1600）每次都會不同，應排除。
