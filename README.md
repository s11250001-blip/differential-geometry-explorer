# Differential Geometry Explorer

互動式微分幾何探索器：以 3D 曲面視覺化與數值計算，探索第一、第二基本形式、主曲率、平均曲率與高斯曲率。

## 功能
- 四種代表性曲面：拋物柱面、平坦點曲面、參數族、環狀谷底曲面。
- 可旋轉、縮放的 3D 曲面視圖。
- 即時計算第一基本形式、第二基本形式、主曲率、平均曲率與高斯曲率。
- 顯示固定平面相切曲線上的曲率性質。
- 繁體中文、深色介面。

## 本機開發
```bash
npm install
npm run dev
```

## 測試與建置
```bash
npm test
npm run build
```

## 部署
此專案使用 Vite，可直接匯入 Vercel。Framework Preset 選 Vite，Build Command 為 `npm run build`，Output Directory 為 `dist`。

## 數學慣例
對圖形曲面 z=f(x,y)，採向上單位法向量
\[
N=\frac{(-f_x,-f_y,1)}{\sqrt{1+f_x^2+f_y^2}}.
\]
第一基本形式係數為 E=1+f_x²、F=f_xf_y、G=1+f_y²；第二基本形式係數為 e=f_xx/W、f=f_xy/W、g=f_yy/W，其中 W=√(1+f_x²+f_y²)。形狀算子矩陣為 I⁻¹II，其特徵值為主曲率。
