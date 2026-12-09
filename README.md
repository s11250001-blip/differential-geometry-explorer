# Differential Geometry Explorer

繁體中文互動式微分幾何探索器，提供三個互動分頁：

1. **定理視覺化**：展示曲面沿曲線與固定平面相切時，曲線上的點為拋物點或平坦點。
2. **Point Type Explorer**：探索 Elliptic、Hyperbolic、Parabolic、Planar 四種點型，並可調整主曲率 k₁、k₂。
3. **基本形式計算器**：選擇四種圖形曲面並調整參數點 (x,y)，即時計算第一基本形式 I、第二基本形式 II、形狀算子、主曲率、平均曲率、高斯曲率與點型。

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
使用 Vite，可匯入 Vercel。Framework Preset 選 Vite，Build Command 為 `npm run build`，Output Directory 為 `dist`。

## 數學慣例
對圖形曲面 X(x,y)=(x,y,f(x,y))，採向上單位法向量
\[
N=\frac{(-f_x,-f_y,1)}{\sqrt{1+f_x^2+f_y^2}}.
\]
第一基本形式 I 的係數為 E=1+f_x²、F=f_xf_y、G=1+f_y²；第二基本形式 II 的係數為 e=f_xx/W、f=f_xy/W、g=f_yy/W，其中 W=√(1+f_x²+f_y²)。形狀算子為 S=I⁻¹II，其特徵值為主曲率。
