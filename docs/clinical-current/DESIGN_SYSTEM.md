# EVERGREEN / CLINICAL CURRENT

## 實作邊界

`themes/clinical-current.css` 所有選擇器限定 `body.eg-sheet[data-color-mode="ocean"]`，並包在screen media內。`themes/clinical-current.js`僅調整可還原的標籤單位及圖表外觀。`index.html`只新增兩個資源引用；原始HTML、inline CSS與所有inline JS逐位元相同。沒有新增框架、字型下載、背景動畫、政治素材或資料欄位。

## Semantic color tokens

以下為Evergreen自訂色碼，非官方洋流色票。完整權威定義在CSS；舊有`--eg-*`只作相容橋接。

| 語意 | token | 值 |
|---|---|---|
| 畫布／主表面／次表面 | canvas / surface / surface-secondary | #e5e7e3 / #fafbf8 / #eef0ea |
| 主要／次要／輔助文字 | text / text-secondary / text-muted | #202722 / #414c43 / #59635a |
| 品牌／hover／active | accent / accent-hover / accent-active | #f26322 / #e55819 / #ce4c10 |
| 分隔／必要邊界 | border / border-strong | #bac1b7 / #7b877b |
| 焦點 | focus | #245b73 |
| 選取 | selected | #e5ebe2 |
| 停用背景／文字 | disabled / disabled-text | #e2e5df / #60695f |
| 錯誤文字／背景 | status-error / status-error-surface | #c53030 / #fff5f5 |
| 警告文字／背景 | status-warning / status-warning-surface | #975a16 / #fffaf0 |
| 成功文字／背景 | status-success / status-success-surface | #276749 / #f0fff4 |
| 圖表網格／文字／標記外框 | chart-grid / chart-text / chart-outline | #cbd2c7 / #414c43 / #303a31 |

橘色不能作小字文字或警告色。主按鈕為深色底＋紙白文字，橘色僅為5px側邊。選取使用深色線＋底色；焦點為藍色2px outline/2px offset，避免與紅色錯誤混淆。一般border是群組分隔，必要輸入框使用strong border。

## Typography

Arial → Microsoft JhengHei → Noto Sans TC → sans-serif；數值使用Consolas → SFMono-Regular → Liberation Mono → monospace。無外部字型依賴，實際中文字體依工作站決定。數值使用等寬字形與tabular-nums，不改精度或四捨五入邏輯。

| 角色 | 一般尺寸 | 規則 |
|---|---:|---|
| 病患名／品牌／頁標 | 28 / 22 / 20px | 病患優先，品牌非最大標題 |
| 區塊／欄位 | 15 / 14px | 區塊700、欄位500，不全面粗體 |
| 表單數值 | 18px | 500，已填原生placeholder狀態650 |
| 單位／輔助／導航 | 12 / 13 / 14px | 單位常駐標籤下行；不是新增英文裝飾 |
| 表格／時間 | 13 / 13–14px | 表頭HH:mm不換行；一般數據等寬對齊 |
| 長輩模式 | 欄位18 / 數值20 / 表格18px | 沿用原年齡入口與切換，不改吐槽詞 |
| Canvas舊座標／圖例 | 10 / 11px | 沿用；為保護圖表高度與繪圖區，此輪未改，列為已知限制 |

## Grid、spacing、border及density

4/8/12/16/24px間距；1px分隔、2px章節結構；2px圓角，無投影。主頁共用內容左緣；桌面固定時間欄142px＋彈性生命徵象網格，藥物／輸液作次群組。1200px以下生命徵象轉六欄，760px以下三欄，長輩模式手機兩欄。保留原章節導航與表單DOM順序。側欄56px，編號16px，選取使用3px深色索引線。

## Component variants及互動

未填：穩定的強邊界、正常字重與placeholder。已填：CSS原生`:placeholder-shown`判斷；不寫入value、class或data屬性，避免動態藥物表格HTML被儲存時帶入外觀資訊。聚焦：2px藍框。唯讀：次表面＋虛線。停用：灰底灰字與not-allowed。錯誤：沿用原始紅色語意與aria-invalid，不改驗證規則。

主操作深底；次操作紙白框線；切換選取具有底色＋線階。病患與計畫採留白和上分隔建立群組；可動態增刪的藥物表格保留必要容器。匯出、草稿、版本與長輩對話框共享字體、邊界和焦點規則。

## 資料視覺化與臨床語意

原圖表8個參數的線色、填色、符號、半徑、旋轉、資料、min/max、step、callback、繪圖尺寸均不修改。Pulse rgba(255,99,132,1)、Sys/Dia rgba(54,162,235,1)、Mean rgba(75,192,192,1)、SpO₂ #805ad5、ETCO₂ #38a169、RR red、Temp #d53f8c。

只統一背景、網格及文字色；為維持原色同時提升小標記辨識，添加1px深色point outline。切換其他主題、列印前還原各圖表原設定，列印後再套用。這些token是原語意記錄，不是將資料色替換成品牌色。舊圖表部分彩色連線本身仍低於3:1，此輪不改原色，不能宣稱圖表全面通過WCAG。

## 維護及回滾

主題adapter不碰儲存key、資料schema、計算式、快捷鍵或匯出函式。新增元件先使用semantic token，避免新增裸色；所有規則維持ocean scope。更動臨床行為須另案。完整回滾：revert本分支提交；快速回滾：刪除index兩個theme引用，即回到base `1f3adbbecdb45771672785eb53021f2bc4019930` 的原介面。這輪沒有資料遷移，無需病歷回復。
