# Differential Geometry Explorer

互動式微分幾何探索器：以 3D 曲面視覺化與數值計算，探索曲面上四種典型點的幾何分類，以及第一、第二基本形式、主曲率、平均曲率與高斯曲率。

## 功能
- 四種 Point Type 範例：Elliptic、Hyperbolic、Parabolic、Planar。
- 可旋轉、縮放的 3D 曲面視圖，並標示原點觀察位置。
- 即時計算第一基本形式、第二基本形式、形狀算子、主曲率、平均曲率與高斯曲率。
- 依主曲率與高斯曲率自動判斷點型。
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

## 四種範例曲面
- **Elliptic**：z=x²+y²，原點主曲率為 (2,2)，K>0。
- **Hyperbolic**：z=x²−y²，原點主曲率為 (2,−2)，K<0。
- **Parabolic**：z=y²，原點主曲率為 (0,2)，K=0。
- **Planar**：z=x⁴+y⁴，原點主曲率為 (0,0)，K=0；曲面在原點附近仍不是平面。
