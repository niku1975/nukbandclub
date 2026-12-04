# NUK HOT MUSIC 社辦預約系統 v0.7

這是可直接放在 GitHub Pages 的靜態前端。預約採測試資料，未連接 Supabase 或任何資料庫。共用密碼欄已停用，頁面不收集或驗證密碼。請使用測試名稱，因為姓名會顯示於時段表。

## 上傳至 GitHub Pages

1. 開啟 [niku1975/nukbandclub](https://github.com/niku1975/nukbandclub)，切到 `main` 分支的最外層。
2. 點 **Add file → Upload files**，一次上傳 `index.html`、`booking.html`、`rules.html`、`style.css`、`app.js`、`README.md`。若使用下載壓縮檔，先解壓縮，再選六個檔案。新版 `index.html` 會更新原測試首頁。
3. 點 **Commit changes** 並提交到 `main`。沿用既有 GitHub Pages 的 `main` / `(root)` 設定。
4. 部署完成後，開啟 [社辦預約系統](https://niku1975.github.io/nukbandclub/) 測試。

## 測試方式

- 在同一分頁點今日 09:00 的空白格。表單應預填今日、09:00–09:30。填寫測試名稱後送出，確認姓名顯示在首頁。
- 從「新增預約」選今日 10:00–11:00 並送出。此時段有內建示範預約，表單應顯示重疊提示。09:30–10:00 可與示範預約首尾相接。
- 測試預約只存於目前瀏覽器分頁，重新整理會保留。另開獨立分頁可開始一輪測試。請透過網站網址測試，瀏覽器可能限制直接開啟本機檔案時的分頁儲存。
- 「使用說明」導向獨立頁面。社辦使用規則標示為草案。

## 維護

`index.html` 顯示台北時間今日起七天，`booking.html` 提供填單，`rules.html` 提供說明及規則草案。`style.css` 管理共用版面，`app.js` 處理日期、時段、衝突檢查及分頁儲存。頁面與資源使用相對路徑，適用於 `/nukbandclub/` 子路徑。
