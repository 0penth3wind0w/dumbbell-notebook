# 啞鈴練習簿

以 Preact、TypeScript、Vite 與 Tailwind CSS 建置的居家啞鈴訓練頁面。可切換 A、B 課表、瀏覽替代動作，並查看組次、肌群與動作教學。

頁面支援加入主畫面與離線使用。首次連線開啟時會快取頁面和動作內容；之後可離線查看已載入的內容。

## 本機開發

需要 Node.js 26。

```sh
nvm install
nvm use
npm ci
npm run dev
```

型別檢查、建置並預覽：

```sh
npm run typecheck
npm run build
npm run preview
```

## 專案結構

- `src/training.ts`：動作、課表與型別。
- `src/main.tsx`：頁面與互動。
- `src/styles.css`：Tailwind CSS 與主題樣式。
- `src/BodyMap.tsx`：肌群示意圖。
